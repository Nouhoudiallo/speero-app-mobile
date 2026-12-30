import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

// Durée de vie d'un signalement
export const REPORT_LIFETIME_MS = 24 * 60 * 60 * 1000;

// Reste largement sous les limites d'une transaction Convex
const BATCH_SIZE = 200;

/**
 * Supprime les signalements créés il y a plus de 24 h, avec leurs
 * confirmations. Appelée par crons.ts.
 *
 * Les points et les statistiques (user_stats) ne changent pas : un signalement
 * expiré a bien été utile, contrairement à un signalement que son auteur
 * retire.
 */
export const deleteExpiredReports = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const cutoff = Date.now() - REPORT_LIFETIME_MS;
    let budget = BATCH_SIZE;

    while (budget > 0) {
      const report = await ctx.db
        .query("reports")
        .withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff))
        .first();
      if (!report) return null;

      const confirmations = await ctx.db
        .query("report_confirmations")
        .withIndex("by_report", (q) => q.eq("report_id", report._id))
        .take(budget);
      for (const confirmation of confirmations) {
        await ctx.db.delete(confirmation._id);
      }
      budget -= confirmations.length;
      if (budget <= 0) break;

      await ctx.db.delete(report._id);
      budget--;
    }

    // Il en reste peut-être : continuer dans une nouvelle transaction
    await ctx.scheduler.runAfter(0, internal.cleanup.deleteExpiredReports, {});
    return null;
  },
});
