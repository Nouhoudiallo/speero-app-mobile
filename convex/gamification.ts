import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * ALGORITHME DE GAMIFICATION SPEERO
 * 
 * Points System:
 * - Créer un rapport: +15 points
 * - Rapport confirmé par quelqu'un: +2 points (par confirmation)
 * - Confirmer un rapport: +5 points
 * 
 * Niveaux:
 * - Niveau 1: 0-99 points
 * - Niveau 2: 100-249 points
 * - Niveau 3: 250-499 points
 * - Niveau 4: 500-999 points
 * - Niveau 5: 1000+ points
 */

// Constantes de scoring
const SCORING = {
  CREATE_REPORT: 15,
  CONFIRM_REPORT: 5,
  REPORT_CONFIRMED_BY_OTHER: 2,
}

// Constante de confirmations requises pour marquer un rapport comme résolu
const CONFIRMATIONS_THRESHOLD = 3;

// Calcule le niveau basé sur les points
const calculateLevel = (points: number): number => {
  if (points >= 1000) return 5;
  if (points >= 500) return 4;
  if (points >= 250) return 3;
  if (points >= 100) return 2;
  return 1;
}

// Mettre à jour la série en jours
const updateStreak = async (ctx: any, userId: string): Promise<number> => {
  const userStats = await ctx.db.query("user_stats").withIndex("by_user_id", (q: any) =>
    q.eq("user_id", userId)
  ).first();

  if (!userStats) {
    // Première activité
    return 1;
  }

  const lastActivityDate = userStats.last_activity_date ? new Date(userStats.last_activity_date) : null;
  const today = new Date();
  
  if (!lastActivityDate) {
    return 1;
  }

  // Vérifier si c'est le même jour
  const isSameDay = 
    lastActivityDate.getFullYear() === today.getFullYear() &&
    lastActivityDate.getMonth() === today.getMonth() &&
    lastActivityDate.getDate() === today.getDate();

  if (isSameDay) {
    // Même jour, la série continue
    return userStats.streak_days || 1;
  }

  // Vérifier si c'est le jour suivant
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const isConsecutiveDay = 
    lastActivityDate.getFullYear() === yesterday.getFullYear() &&
    lastActivityDate.getMonth() === yesterday.getMonth() &&
    lastActivityDate.getDate() === yesterday.getDate();

  if (isConsecutiveDay) {
    // Jour suivant, augmenter la série
    return (userStats.streak_days || 1) + 1;
  }

  // Sinon, réinitialiser la série
  return 1;
}

// Calculer le rang global de l'utilisateur
const calculateGlobalRank = async (ctx: any, userId: string): Promise<number> => {
  const allStats = await ctx.db.query("user_stats").collect();
  
  const userStats = allStats.find((stat: any) => stat.user_id === userId);
  if (!userStats) return 0;

  // Trier par points décroissants
  const sortedStats = allStats.sort((a: any, b: any) => (b.points || 0) - (a.points || 0));
  
  // Trouver la position (index + 1)
  const rank = sortedStats.findIndex((stat: any) => stat.user_id === userId) + 1;
  
  return rank;
}

// Initialiser ou mettre à jour les stats utilisateur
export const initializeUserStats = mutation({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    const existingStats = await ctx.db.query("user_stats").withIndex("by_user_id", (q) =>
      q.eq("user_id", userId)
    ).first();

    if (existingStats) {
      return existingStats;
    }

    const newStats = await ctx.db.insert("user_stats", {
      user_id: userId,
      total_reports: 0,
      total_confirmations: 0,
      recent_reports: 0,
      rank_position: 1,
      user_level: 1,
      badges: [],
      points: 0,
      streak_days: 0,
      last_activity_date: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return newStats;
  },
});

// Ajouter des points quand un rapport est créé
export const addPointsForReportCreation = mutation({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    // Initialiser les stats si nécessaire
    let userStats = await ctx.db.query("user_stats").withIndex("by_user_id", (q) =>
      q.eq("user_id", userId)
    ).first();

    if (!userStats) {
      await ctx.db.insert("user_stats", {
        user_id: userId,
        total_reports: 0,
        total_confirmations: 0,
        recent_reports: 0,
        rank_position: 1,
        user_level: 1,
        badges: [],
        points: 0,
        streak_days: 0,
        last_activity_date: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      
      userStats = await ctx.db.query("user_stats").withIndex("by_user_id", (q) =>
        q.eq("user_id", userId)
      ).first();
    }

    if (!userStats) {
      throw new Error("Failed to initialize user stats");
    }

    // Calculer la nouvelle série
    const newStreak = await updateStreak(ctx, userId);
    
    // Ajouter les points
    const newPoints = (userStats.points || 0) + SCORING.CREATE_REPORT;
    const newLevel = calculateLevel(newPoints);
    const newRank = await calculateGlobalRank(ctx, userId);
    const newTotalReports = (userStats.total_reports || 0) + 1;

    const updatedStats = await ctx.db.patch(userStats._id, {
      total_reports: newTotalReports,
      points: newPoints,
      user_level: newLevel,
      rank_position: newRank,
      streak_days: newStreak,
      last_activity_date: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return {
      success: true,
      pointsAdded: SCORING.CREATE_REPORT,
      totalPoints: newPoints,
      level: newLevel,
      rank: newRank,
      streak: newStreak,
      stats: updatedStats,
    };
  },
});

// Ajouter des points quand un rapport est confirmé
export const addPointsForConfirmation = mutation({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    // Initialiser les stats si nécessaire
    let userStats = await ctx.db.query("user_stats").withIndex("by_user_id", (q) =>
      q.eq("user_id", userId)
    ).first();

    if (!userStats) {
      await ctx.db.insert("user_stats", {
        user_id: userId,
        total_reports: 0,
        total_confirmations: 0,
        recent_reports: 0,
        rank_position: 1,
        user_level: 1,
        badges: [],
        points: 0,
        streak_days: 0,
        last_activity_date: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      
      userStats = await ctx.db.query("user_stats").withIndex("by_user_id", (q) =>
        q.eq("user_id", userId)
      ).first();
    }

    if (!userStats) {
      throw new Error("Failed to initialize user stats");
    }

    // Calculer la nouvelle série
    const newStreak = await updateStreak(ctx, userId);
    
    // Ajouter les points
    const newPoints = (userStats.points || 0) + SCORING.CONFIRM_REPORT;
    const newLevel = calculateLevel(newPoints);
    const newRank = await calculateGlobalRank(ctx, userId);
    const newTotalConfirmations = (userStats.total_confirmations || 0) + 1;

    const updatedStats = await ctx.db.patch(userStats._id, {
      total_confirmations: newTotalConfirmations,
      points: newPoints,
      user_level: newLevel,
      rank_position: newRank,
      streak_days: newStreak,
      last_activity_date: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return {
      success: true,
      pointsAdded: SCORING.CONFIRM_REPORT,
      totalPoints: newPoints,
      level: newLevel,
      rank: newRank,
      streak: newStreak,
      stats: updatedStats,
    };
  },
});

// Ajouter des points au créateur quand son rapport est confirmé par quelqu'un d'autre
export const addPointsForBeingConfirmed = mutation({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    // Initialiser les stats si nécessaire
    let userStats = await ctx.db.query("user_stats").withIndex("by_user_id", (q) =>
      q.eq("user_id", userId)
    ).first();

    if (!userStats) {
      await ctx.db.insert("user_stats", {
        user_id: userId,
        total_reports: 0,
        total_confirmations: 0,
        recent_reports: 0,
        rank_position: 1,
        user_level: 1,
        badges: [],
        points: 0,
        streak_days: 0,
        last_activity_date: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      
      userStats = await ctx.db.query("user_stats").withIndex("by_user_id", (q) =>
        q.eq("user_id", userId)
      ).first();
    }

    if (!userStats) {
      throw new Error("Failed to initialize user stats");
    }

    // Ajouter les points (sans toucher à la série puisque ce n'est pas une action directe de l'utilisateur)
    const newPoints = (userStats.points || 0) + SCORING.REPORT_CONFIRMED_BY_OTHER;
    const newLevel = calculateLevel(newPoints);
    const newRank = await calculateGlobalRank(ctx, userId);

    const updatedStats = await ctx.db.patch(userStats._id, {
      points: newPoints,
      user_level: newLevel,
      rank_position: newRank,
      updated_at: new Date().toISOString(),
    });

    return {
      success: true,
      pointsAdded: SCORING.REPORT_CONFIRMED_BY_OTHER,
      totalPoints: newPoints,
      level: newLevel,
      rank: newRank,
      stats: updatedStats,
    };
  },
});

// Récupérer le classement global
export const getGlobalLeaderboard = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { limit = 50 }) => {
    const allStats = await ctx.db.query("user_stats").collect();
    
    // Trier par points décroissants
    const sorted = allStats
      .sort((a: any, b: any) => (b.points || 0) - (a.points || 0))
      .slice(0, limit);

    // Récupérer les infos utilisateur pour chaque stat
    const leaderboard = await Promise.all(
      sorted.map(async (stat: any) => {
        const userIdObj = stat.user_id;
        // Chercher l'utilisateur
        const users = await ctx.db.query("users").collect();
        const user = users.find((u: any) => u._id.toString() === userIdObj);
        
        return {
          rank: sorted.findIndex((s: any) => s.user_id === stat.user_id) + 1,
          user: user ? {
            id: user._id,
            first_name: user.first_name,
            last_name: user.last_name,
            image_url: user.image_url,
            username: user.username,
          } : null,
          stats: stat,
        };
      })
    );

    return leaderboard;
  },
});

// Récupérer les stats d'un utilisateur avec classement
export const getUserStatsWithRank = query({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    const userStats = await ctx.db.query("user_stats").withIndex("by_user_id", (q) =>
      q.eq("user_id", userId)
    ).first();

    if (!userStats) {
      return null;
    }

    // Calculer le rang actuel
    const rank = await calculateGlobalRank(ctx, userId);

    return {
      ...userStats,
      rank_position: rank,
    };
  },
});

// Vérifier et mettre à jour le statut du rapport si les confirmations dépassent le seuil
export const checkAndUpdateReportStatus = mutation({
  args: {
    reportId: v.string(),
  },
  handler: async (ctx, { reportId }) => {
    // Récupérer le rapport
    const report = await ctx.db.query("reports").collect()
      .then(reports => reports.find(r => r._id.toString() === reportId));

    if (!report) {
      throw new Error("Report not found");
    }

    // Compter les confirmations du rapport
    const confirmations = await ctx.db.query("report_confirmations")
      .withIndex("by_report", (q) => q.eq("report_id", reportId))
      .collect();

    const confirmationCount = confirmations.length;

    // Si le nombre de confirmations dépasse le seuil et le rapport n'est pas déjà résolu
    if (confirmationCount >= CONFIRMATIONS_THRESHOLD && report.status !== "resolved") {
      const updatedReport = await ctx.db.patch(report._id, {
        status: "resolved",
        updated_at: new Date().toISOString(),
      });

      return {
        success: true,
        reportUpdated: true,
        confirmationCount,
        newStatus: "resolved",
        message: `Report marked as resolved with ${confirmationCount} confirmations!`,
      };
    }

    return {
      success: true,
      reportUpdated: false,
      confirmationCount,
      currentStatus: report.status,
      message: `Report has ${confirmationCount} confirmations (${CONFIRMATIONS_THRESHOLD} needed to resolve)`,
    };
  },
});
