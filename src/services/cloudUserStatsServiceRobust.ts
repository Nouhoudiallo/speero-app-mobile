/**
 * ⚡ SERVICE DE FALLBACK AMÉLIORÉ - Gestion robuste des utilisateurs
 * Ce service implémente une logique de fallback intelligente pour éviter
 * les erreurs d'ajout d'utilisateurs
 */
import Logger from '../utils/logger';
import { SupabaseService } from './supabaseService';

export interface UserStatsDisplay {
  totalReports: number;
  totalConfirmations: number;
  recentReports: number;
  rank: number;
  level: number;
  badges: string[];
  points: number;
  streakDays: number;
}

export class CloudUserStatsServiceRobust {
  private static supabase = (SupabaseService as any).getClient();

  /**
   * Créer des statistiques par défaut avec fallback intelligent
   */
  static async createDefaultStatsWithFallback(userId: string): Promise<UserStatsDisplay> {
    Logger.debug(`🛡️ Création statistiques robuste pour: ${userId}`);

    // Statistiques par défaut comme fallback
    const defaultStats: UserStatsDisplay = {
      totalReports: 0,
      totalConfirmations: 0,
      recentReports: 0,
      rank: 1,
      level: 1,
      badges: [],
      points: 0,
      streakDays: 0
    };

    try {
      // Tentative 1: Création normale dans user_stats
      const { data, error } = await this.supabase
        .from('user_stats')
        .insert({
          user_id: userId,
          total_reports: 0,
          total_confirmations: 0,
          recent_reports: 0,
          rank_position: 1,
          user_level: 1,
          badges: [],
          points: 0,
          streak_days: 0,
          last_activity_date: new Date().toISOString()
        })
        .select()
        .single();

      if (!error && data) {
        Logger.debug(`✅ Statistiques créées en base pour: ${userId}`);
        return defaultStats;
      }

      // Gestion des erreurs spécifiques
      if (error) {
        if (error.code === '42501') {
          Logger.warn(`⚠️ Erreur RLS détectée pour ${userId} - utilisation du mode fallback`);
          await this.logFallbackUsage(userId, 'RLS_ERROR');
        } else if (error.code === '23503') {
          Logger.warn(`⚠️ Contrainte FK pour ${userId} - utilisateur pas encore propagé`);
          await this.logFallbackUsage(userId, 'FK_ERROR');
        } else {
          Logger.warn(`⚠️ Erreur inconnue pour ${userId}:`, error);
          await this.logFallbackUsage(userId, 'UNKNOWN_ERROR');
        }
      }

    } catch (exception) {
      Logger.warn(`⚠️ Exception lors de la création stats pour ${userId}:`, exception);
      await this.logFallbackUsage(userId, 'EXCEPTION');
    }

    // Fallback: Retourner les stats par défaut
    Logger.debug(`🔄 Mode fallback activé pour ${userId}`);
    return defaultStats;
  }

  /**
   * Récupérer les statistiques avec fallback intelligent
   */
  static async getUserStatsWithFallback(userId: string): Promise<UserStatsDisplay> {
    try {
      // Tentative 1: Récupération depuis user_stats
      const { data, error } = await this.supabase
        .from('user_stats')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (!error && data) {
        return {
          totalReports: data.total_reports || 0,
          totalConfirmations: data.total_confirmations || 0,
          recentReports: data.recent_reports || 0,
          rank: data.rank_position || 1,
          level: data.user_level || 1,
          badges: Array.isArray(data.badges) ? data.badges : [],
          points: data.points || 0,
          streakDays: data.streak_days || 0
        };
      }

      // Fallback: Calcul en temps réel
      Logger.debug(`🔄 Calcul temps réel des stats pour ${userId}`);
      return await this.calculateRealTimeStats(userId);

    } catch (error) {
      Logger.warn(`⚠️ Erreur récupération stats pour ${userId}:`, error);
      return await this.calculateRealTimeStats(userId);
    }
  }

  /**
   * Calculer les statistiques en temps réel depuis les tables de base
   */
  private static async calculateRealTimeStats(userId: string): Promise<UserStatsDisplay> {
    try {
      // Compter les signalements
      const { count: totalReports } = await this.supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      // Compter les confirmations
      const { count: totalConfirmations } = await this.supabase
        .from('report_confirmations')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      // Signalements récents (7 derniers jours)
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      
      const { count: recentReports } = await this.supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', weekAgo.toISOString());

      const stats: UserStatsDisplay = {
        totalReports: totalReports || 0,
        totalConfirmations: totalConfirmations || 0,
        recentReports: recentReports || 0,
        rank: 1,
        level: Math.floor((totalReports || 0) / 5) + 1,
        badges: [],
        points: (totalReports || 0) * 10 + (totalConfirmations || 0) * 2,
        streakDays: 0
      };

      Logger.debug(`✅ Statistiques calculées en temps réel pour ${userId}:`, stats);
      return stats;

    } catch (error) {
      Logger.error(`❌ Erreur calcul temps réel pour ${userId}:`, error);
      
      // Dernier fallback: statistiques vides
      return {
        totalReports: 0,
        totalConfirmations: 0,
        recentReports: 0,
        rank: 1,
        level: 1,
        badges: [],
        points: 0,
        streakDays: 0
      };
    }
  }

  /**
   * Enregistrer l'utilisation du mode fallback pour le debugging
   */
  private static async logFallbackUsage(userId: string, reason: string): Promise<void> {
    try {
      Logger.debug(`Fallback utilisé pour ${userId}: ${reason}`);
      
      // On pourrait enregistrer dans une table de logs si nécessaire
      // await this.supabase.from('fallback_logs').insert({
      //   user_id: userId,
      //   reason: reason,
      //   timestamp: new Date().toISOString()
      // });
      
    } catch (error) {
      // Ne pas faire échouer le processus principal pour un problème de log
      Logger.warn('Impossible de logger le fallback:', error);
    }
  }

  /**
   * Vérifier si le mode fallback est nécessaire pour un utilisateur
   */
  static async checkFallbackNeeded(userId: string): Promise<boolean> {
    try {
      const { data, error } = await this.supabase
        .from('user_stats')
        .select('user_id')
        .eq('user_id', userId)
        .single();

      return !data || !!error;
    } catch (error) {
      return true; // En cas de doute, utiliser le fallback
    }
  }
}
