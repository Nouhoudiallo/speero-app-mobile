import { ConvexError } from "convex/values";
import { Doc } from "../_generated/dataModel";
import { QueryCtx } from "../_generated/server";

/** Utilisateur Convex correspondant au jeton de connexion, ou `null`. */
export async function getCurrentUser(
  ctx: QueryCtx,
): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) =>
      q.eq("tokenIdentifier", identity.tokenIdentifier),
    )
    .first();
}

/** Comme `getCurrentUser`, mais refuse l'appel si personne n'est connecté. */
export async function requireCurrentUser(
  ctx: QueryCtx,
): Promise<Doc<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new ConvexError({
      code: "UNAUTHENTICATED",
      message: "Connexion requise.",
    });
  }
  const user = await getCurrentUser(ctx);
  if (!user) {
    throw new ConvexError({
      code: "USER_NOT_FOUND",
      message: "Compte introuvable. Reconnectez-vous.",
    });
  }
  return user;
}
