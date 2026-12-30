import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import {
  MutationCtx,
  action,
  internalMutation,
} from "./_generated/server";

/**
 * Suppression définitive du compte de l'utilisateur connecté.
 *
 * Nécessite la variable d'environnement Convex `CLERK_SECRET_KEY` (clé secrète
 * de la même instance Clerk que l'application). Ne jamais la mettre dans
 * l'application mobile.
 *
 * Les données Convex partent d'abord, le compte Clerk ensuite : si une étape
 * échoue, l'utilisateur peut toujours se connecter et recommencer. Chaque
 * étape accepte d'être rejouée.
 */

// Reste largement sous les limites d'une transaction Convex
const BATCH_SIZE = 200;

export const deleteMyAccount = action({
  args: {},
  handler: async (ctx): Promise<{ deleted: true }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({
        code: "UNAUTHENTICATED",
        message: "Connexion requise.",
      });
    }

    // Vérifier la configuration avant de supprimer quoi que ce soit
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey) {
      console.error("deleteMyAccount: CLERK_SECRET_KEY is not configured");
      throw new ConvexError({
        code: "NOT_CONFIGURED",
        message: "La suppression est indisponible pour le moment.",
      });
    }

    const clerkUserUrl = `https://api.clerk.com/v1/users/${encodeURIComponent(identity.subject)}`;
    const headers = { Authorization: `Bearer ${secretKey}` };

    // Une clé d'une autre instance Clerk (test ou production) ne trouve pas
    // l'utilisateur : refuser avant d'effacer des données
    const lookup = await fetch(clerkUserUrl, { headers });
    if (!lookup.ok) {
      console.error(`deleteMyAccount: Clerk lookup returned ${lookup.status}`);
      throw new ConvexError({
        code: "NOT_CONFIGURED",
        message: "La suppression est indisponible pour le moment.",
      });
    }

    let done = false;
    while (!done) {
      done = await ctx.runMutation(internal.account.deleteUserDataBatch, {
        tokenIdentifier: identity.tokenIdentifier,
      });
    }

    const response = await fetch(clerkUserUrl, { method: "DELETE", headers });
    // 404 : supprimé entre-temps par une demande simultanée
    if (!response.ok && response.status !== 404) {
      console.error(`deleteMyAccount: Clerk returned ${response.status}`);
      throw new ConvexError({
        code: "ACCOUNT_DELETION_INCOMPLETE",
        message: "La suppression n'est pas terminée. Réessayez.",
      });
    }

    return { deleted: true };
  },
});

/** Supprime un lot de données. Retourne `true` quand il ne reste rien. */
export const deleteUserDataBatch = internalMutation({
  args: { tokenIdentifier: v.string() },
  handler: async (ctx, { tokenIdentifier }): Promise<boolean> => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", tokenIdentifier))
      .first();
    if (!user) return true;

    let budget = BATCH_SIZE;

    // Signalements de l'utilisateur, avec les confirmations reçues
    while (budget > 0) {
      const report = await ctx.db
        .query("reports")
        .withIndex("by_user", (q) => q.eq("user_id", user._id))
        .first();
      if (!report) break;
      budget -= await deleteConfirmations(ctx, report._id, budget);
      if (budget <= 0) return false;
      await ctx.db.delete(report._id);
      budget--;
    }

    // Confirmations données aux signalements des autres
    const given = await ctx.db
      .query("report_confirmations")
      .withIndex("by_user", (q) => q.eq("user_id", user._id))
      .take(budget);
    for (const confirmation of given) {
      await ctx.db.delete(confirmation._id);
    }
    budget -= given.length;
    if (budget <= 0) return false;

    const devices = await ctx.db
      .query("push_devices")
      .withIndex("by_user", (q) => q.eq("user_id", user._id))
      .collect();
    for (const device of devices) {
      await ctx.db.delete(device._id);
    }

    const stats = await ctx.db
      .query("user_stats")
      .withIndex("by_user_id", (q) => q.eq("user_id", user._id))
      .collect();
    for (const stat of stats) {
      await ctx.db.delete(stat._id);
    }

    // Le profil en dernier : il permet de retrouver le reste en cas de reprise
    await ctx.db.delete(user._id);
    return false;
  },
});

async function deleteConfirmations(
  ctx: MutationCtx,
  reportId: string,
  limit: number,
): Promise<number> {
  const confirmations = await ctx.db
    .query("report_confirmations")
    .withIndex("by_report", (q) => q.eq("report_id", reportId))
    .take(limit);
  for (const confirmation of confirmations) {
    await ctx.db.delete(confirmation._id);
  }
  return confirmations.length;
}
