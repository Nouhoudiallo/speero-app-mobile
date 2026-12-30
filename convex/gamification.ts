import { ConvexError, v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { MutationCtx, QueryCtx, query } from "./_generated/server";
import { getCurrentUser } from "./model/auth";

/**
 * ALGORITHME DE GAMIFICATION SPEERO
 *
 * Points System:
 * - Créer un rapport: +15 points (repris si l'auteur supprime le rapport)
 * - Rapport confirmé par quelqu'un: +2 points (par confirmation)
 * - Confirmer un rapport: +5 points
 *
 * Niveaux:
 * - Niveau 1: 0-99 points
 * - Niveau 2: 100-249 points
 * - Niveau 3: 250-499 points
 * - Niveau 4: 500-999 points
 * - Niveau 5: 1000+ points
 *
 * SÉCURITÉ : les points ne sont attribués que par les mutations de report.ts,
 * dans la même transaction que l'action. Les fonctions ci-dessous sont de
 * simples fonctions TypeScript : ne pas les exporter comme `mutation`, sinon
 * n'importe qui pourrait s'attribuer des points.
 */

const SCORING = {
  CREATE_REPORT: 15,
  CONFIRM_REPORT: 5,
  REPORT_CONFIRMED_BY_OTHER: 2,
};

const calculateLevel = (points: number): number => {
  if (points >= 1000) return 5;
  if (points >= 500) return 4;
  if (points >= 250) return 3;
  if (points >= 100) return 2;
  return 1;
};

const utcDay = (date: Date): number =>
  Math.floor(date.getTime() / (24 * 60 * 60 * 1000));

// Nouvelle série de jours après une activité aujourd'hui
const nextStreak = (stats: Doc<"user_stats">): number => {
  // Aucune action encore récompensée : la série commence
  if (!stats.last_activity_date || !stats.streak_days) return 1;

  const gap =
    utcDay(new Date()) - utcDay(new Date(stats.last_activity_date));
  if (gap === 0) return stats.streak_days;
  if (gap === 1) return stats.streak_days + 1;
  return 1;
};

const calculateGlobalRank = async (
  ctx: QueryCtx,
  userId: string,
): Promise<number> => {
  const allStats = await ctx.db.query("user_stats").collect();
  const sorted = allStats.sort((a, b) => (b.points || 0) - (a.points || 0));
  return sorted.findIndex((stat) => stat.user_id === userId) + 1;
};

const findStats = (ctx: QueryCtx, userId: string) =>
  ctx.db
    .query("user_stats")
    .withIndex("by_user_id", (q) => q.eq("user_id", userId))
    .first();

const getOrCreateStats = async (
  ctx: MutationCtx,
  userId: string,
): Promise<Doc<"user_stats">> => {
  const existing = await findStats(ctx, userId);
  if (existing) return existing;

  const now = new Date().toISOString();
  const id = await ctx.db.insert("user_stats", {
    user_id: userId,
    total_reports: 0,
    total_confirmations: 0,
    recent_reports: 0,
    rank_position: 1,
    user_level: 1,
    badges: [],
    points: 0,
    streak_days: 0,
    last_activity_date: now,
    created_at: now,
    updated_at: now,
  });
  return (await ctx.db.get(id))!;
};

const applyChange = async (
  ctx: MutationCtx,
  userId: Id<"users">,
  change: {
    points: number;
    reports?: number;
    confirmations?: number;
    isActivity?: boolean;
  },
) => {
  const stats = await getOrCreateStats(ctx, userId);
  const now = new Date().toISOString();
  const points = Math.max(0, (stats.points || 0) + change.points);

  await ctx.db.patch(stats._id, {
    points,
    user_level: calculateLevel(points),
    total_reports: Math.max(
      0,
      (stats.total_reports || 0) + (change.reports ?? 0),
    ),
    total_confirmations: Math.max(
      0,
      (stats.total_confirmations || 0) + (change.confirmations ?? 0),
    ),
    ...(change.isActivity
      ? { streak_days: nextStreak(stats), last_activity_date: now }
      : {}),
    updated_at: now,
  });
  await ctx.db.patch(stats._id, {
    rank_position: await calculateGlobalRank(ctx, userId),
  });
};

/** L'utilisateur vient de créer un signalement. */
export const awardReportCreation = (ctx: MutationCtx, userId: Id<"users">) =>
  applyChange(ctx, userId, {
    points: SCORING.CREATE_REPORT,
    reports: 1,
    isActivity: true,
  });

/**
 * L'utilisateur supprime son signalement : sans cela, créer puis supprimer en
 * boucle donnerait des points sans limite.
 */
export const revokeReportCreation = (ctx: MutationCtx, userId: Id<"users">) =>
  applyChange(ctx, userId, { points: -SCORING.CREATE_REPORT, reports: -1 });

/** L'utilisateur vient de confirmer le signalement de quelqu'un d'autre. */
export const awardConfirmation = (ctx: MutationCtx, userId: Id<"users">) =>
  applyChange(ctx, userId, {
    points: SCORING.CONFIRM_REPORT,
    confirmations: 1,
    isActivity: true,
  });

/** Le signalement de l'utilisateur vient d'être confirmé par un autre. */
export const awardBeingConfirmed = (ctx: MutationCtx, userId: Id<"users">) =>
  applyChange(ctx, userId, { points: SCORING.REPORT_CONFIRMED_BY_OTHER });

/**
 * Stats et rang de l'utilisateur connecté. `userId` reste accepté pour les
 * versions déjà installées de l'application, mais seul son propre identifiant
 * est autorisé.
 */
export const getUserStatsWithRank = query({
  args: {
    userId: v.optional(v.string()),
  },
  handler: async (ctx, { userId }) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    if (userId !== undefined && userId !== user._id) {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Accès refusé.",
      });
    }

    const stats = await findStats(ctx, user._id);
    if (!stats) return null;

    return {
      ...stats,
      rank_position: await calculateGlobalRank(ctx, user._id),
    };
  },
});
