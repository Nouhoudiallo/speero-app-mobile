import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
} from "./_generated/server";
import { requireCurrentUser } from "./model/auth";
import {
  PushMessage,
  getFcmCredentials,
  sendToDevice,
} from "./model/fcm";

/**
 * Notifications push (Firebase Cloud Messaging).
 *
 * Nécessite la variable d'environnement Convex `FIREBASE_SERVICE_ACCOUNT`
 * (contenu JSON de la clé du compte de service Firebase). Ne jamais la mettre
 * dans l'application mobile ni dans Git. Sans elle, les signalements
 * fonctionnent normalement mais aucune notification n'est envoyée.
 */

const MAX_FID_LENGTH = 256;
const MAX_DEVICES_PER_USER = 10;
const DEVICES_PER_BATCH = 100;
const PARALLEL_SENDS = 20;
const MAX_RETRIES = 3;
const FIRST_RETRY_DELAY_MS = 15 * 1000;

const SEVERITY_LABELS = {
  low: "Circulation fluide",
  medium: "Circulation moyenne",
  high: "Circulation dense",
};

/** Associe l'appareil à l'utilisateur connecté. */
export const registerDevice = mutation({
  args: {
    fid: v.string(),
    platform: v.union(v.literal("ios"), v.literal("android")),
  },
  handler: async (ctx, { fid, platform }) => {
    const user = await requireCurrentUser(ctx);
    if (!fid || fid.length > MAX_FID_LENGTH) {
      throw new ConvexError({
        code: "INVALID_DEVICE",
        message: "Appareil invalide.",
      });
    }

    const updated_at = Date.now();
    const existing = await ctx.db
      .query("push_devices")
      .withIndex("by_fid", (q) => q.eq("fid", fid))
      .first();
    if (existing) {
      // Même téléphone, éventuellement avec un autre compte
      await ctx.db.patch(existing._id, {
        user_id: user._id,
        platform,
        updated_at,
      });
    } else {
      await ctx.db.insert("push_devices", {
        user_id: user._id,
        fid,
        platform,
        updated_at,
      });
    }

    const devices = await ctx.db
      .query("push_devices")
      .withIndex("by_user", (q) => q.eq("user_id", user._id))
      .collect();
    const oldest = devices
      .sort((a, b) => b.updated_at - a.updated_at)
      .slice(MAX_DEVICES_PER_USER);
    for (const device of oldest) {
      await ctx.db.delete(device._id);
    }
    return null;
  },
});

/**
 * Arrête les notifications sur cet appareil.
 *
 * Sans connexion requise : l'application l'appelle aussi juste après une
 * déconnexion. Seul l'appareil connaît son identifiant (FID), qui n'est jamais
 * renvoyé par le serveur.
 */
export const unregisterDevice = mutation({
  args: { fid: v.string() },
  handler: async (ctx, { fid }) => {
    const device = await ctx.db
      .query("push_devices")
      .withIndex("by_fid", (q) => q.eq("fid", fid))
      .first();
    if (device) await ctx.db.delete(device._id);
    return null;
  },
});

/** Texte de la notification, ou `null` si le signalement n'existe plus. */
export const getReportMessage = internalQuery({
  args: { report_id: v.id("reports") },
  handler: async (ctx, { report_id }): Promise<PushMessage | null> => {
    const report = await ctx.db.get(report_id);
    if (!report) return null;

    let category = "Nouveau signalement";
    const categoryId = ctx.db.normalizeId(
      "report_categories",
      report.category_id,
    );
    if (categoryId) {
      category = (await ctx.db.get(categoryId))?.name ?? category;
    } else if (report.category_id === "inondation") {
      category = "Inondation";
    }

    // Ne jamais y ajouter l'auteur (identifiant, nom, e-mail)
    return {
      reportId: report._id,
      title: `⚠️ ${report.title}`,
      body: `${category} · ${SEVERITY_LABELS[report.severity]}`,
    };
  },
});

/** Une page d'appareils à prévenir : tous sauf ceux de l'auteur. */
export const getDevicesToNotify = internalQuery({
  args: {
    report_id: v.id("reports"),
    cursor: v.union(v.string(), v.null()),
  },
  handler: async (
    ctx,
    { report_id, cursor },
  ): Promise<{ fids: string[]; nextCursor: string | null }> => {
    const report = await ctx.db.get(report_id);
    if (!report) return { fids: [], nextCursor: null };
    const page = await ctx.db
      .query("push_devices")
      .paginate({ cursor, numItems: DEVICES_PER_BATCH });
    return {
      fids: page.page
        .filter((device) => device.user_id !== report.user_id)
        .map((device) => device.fid),
      nextCursor: page.isDone ? null : page.continueCursor,
    };
  },
});

export const deleteDevices = internalMutation({
  args: { fids: v.array(v.string()) },
  handler: async (ctx, { fids }) => {
    for (const fid of fids) {
      const device = await ctx.db
        .query("push_devices")
        .withIndex("by_fid", (q) => q.eq("fid", fid))
        .first();
      if (device) await ctx.db.delete(device._id);
    }
    return null;
  },
});

/** Prévient les autres utilisateurs, une page d'appareils à la fois. */
export const notifyNewReport = internalAction({
  args: {
    report_id: v.id("reports"),
    cursor: v.union(v.string(), v.null()),
  },
  handler: async (ctx, { report_id, cursor }): Promise<null> => {
    if (!getFcmCredentials()) {
      console.warn("notifyNewReport: FIREBASE_SERVICE_ACCOUNT is not configured");
      return null;
    }
    const { fids, nextCursor } = await ctx.runQuery(
      internal.notifications.getDevicesToNotify,
      { report_id, cursor },
    );
    if (fids.length > 0) {
      await ctx.scheduler.runAfter(0, internal.notifications.sendReportPush, {
        report_id,
        fids,
        attempt: 0,
      });
    }
    if (nextCursor !== null) {
      await ctx.scheduler.runAfter(0, internal.notifications.notifyNewReport, {
        report_id,
        cursor: nextCursor,
      });
    }
    return null;
  },
});

/** Envoie à une liste d'appareils ; ne réessaie que les échecs passagers. */
export const sendReportPush = internalAction({
  args: {
    report_id: v.id("reports"),
    fids: v.array(v.string()),
    attempt: v.number(),
  },
  handler: async (ctx, { report_id, fids, attempt }): Promise<null> => {
    const credentials = getFcmCredentials();
    if (!credentials) return null;
    // Relu à chaque essai : le signalement a pu être supprimé entre-temps
    const message = await ctx.runQuery(
      internal.notifications.getReportMessage,
      { report_id },
    );
    if (!message) return null;

    const expired: string[] = [];
    const toRetry: string[] = [];
    let rejected = 0;
    for (let i = 0; i < fids.length; i += PARALLEL_SENDS) {
      const group = fids.slice(i, i + PARALLEL_SENDS);
      const results = await Promise.all(
        group.map((fid) => sendToDevice(credentials, fid, message)),
      );
      results.forEach((result, index) => {
        if (result === "unregistered") expired.push(group[index]);
        if (result === "retry") toRetry.push(group[index]);
        if (result === "rejected") rejected++;
      });
    }

    if (expired.length > 0) {
      await ctx.runMutation(internal.notifications.deleteDevices, {
        fids: expired,
      });
    }
    if (toRetry.length > 0 && attempt < MAX_RETRIES) {
      await ctx.scheduler.runAfter(
        FIRST_RETRY_DELAY_MS * 2 ** attempt,
        internal.notifications.sendReportPush,
        { report_id, fids: toRetry, attempt: attempt + 1 },
      );
    }
    console.log(
      `sendReportPush: ${fids.length} devices, ${expired.length} expired, ` +
        `${toRetry.length} temporary failures, ${rejected} rejected`,
    );
    return null;
  },
});
