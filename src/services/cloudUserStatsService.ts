/**
 * Service pour la gestion des statistiques utilisateur persistantes
 * Synchronise avec Supabase pour assurer la persistance entre appareils
 */
import { SupabaseService } from './supabaseService';
import Logger from '../utils/logger';

export interface UserStats {
  id?: string;
  user_id: string;
  total_reports: number;
  total_confirmations: number;
  recent_reports: number;
  rank_position: number;
  user_level: number;
  badges: string[];
  points: number;
  streak_days: number;
  last_activity_date: string;
  created_at?: string;
  updated_at?: string;
}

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

export class CloudUserStatsService {
  private static supabase = (SupabaseService as any).getClient();

  /**
   * Récupérer les statistiques d'un utilisateur depuis la base de données
   */
  static async getUserStats(userId: string): Promise<UserStatsDisplay | null> {
    try {
      Logger.debug(`☁️ Récupération des statistiques pour l'utilisateur: ${userId}`);

      if (!userId) {
        Logger.error('❌ ID utilisateur requis');
        return null;
      }

      // D'abord, vérifier que l'utilisateur existe dans la table users
      const { data: userExists, error: userCheckError } = await this.supabase
        .from('users')
        .select('id')
        .eq('id', userId)
        .single();

      if (userCheckError || !userExists) {
        Logger.warn(`⚠️ Utilisateur ${userId} n'existe pas encore en base. Retour des stats par défaut.`);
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

      // Mettre à jour les statistiques calculées
      await this.updateUserStats(userId);

      // Ensuite, récupérer les statistiques mises à jour
      const { data, error } = await this.supabase
        .from('user_stats')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // Aucune statistique trouvée, créer des statistiques par défaut
          Logger.debug(`📊 Aucune statistique trouvée pour ${userId}, création...`);
          return await this.createDefaultStats(userId);
        }
        Logger.error('❌ Erreur récupération statistiques:', error);
        return null;
      }

      // Convertir au format d'affichage
      const displayStats: UserStatsDisplay = {
        totalReports: data.total_reports || 0,
        totalConfirmations: data.total_confirmations || 0,
        recentReports: data.recent_reports || 0,
        rank: data.rank_position || 1,
        level: data.user_level || 1,
        badges: Array.isArray(data.badges) ? data.badges : [],
        points: data.points || 0,
        streakDays: data.streak_days || 0
      };

      Logger.debug(`✅ Statistiques récupérées pour ${userId}:`, displayStats);
      return displayStats;
    } catch (error) {
      Logger.error('❌ Erreur service statistiques:', error);
      return null;
    }
  }

  /**
   * Mettre à jour les statistiques d'un utilisateur (recalcul automatique)
   */
  static async updateUserStats(userId: string): Promise<boolean> {
    try {
      Logger.debug(`🔄 Mise à jour des statistiques pour: ${userId}`);

      if (!userId) {
        Logger.error('❌ ID utilisateur requis');
        return false;
      }

      // Vérifier d'abord que l'utilisateur existe dans la table users
      const { data: userExists, error: userCheckError } = await this.supabase
        .from('users')
        .select('id')
        .eq('id', userId)
        .single();

      if (userCheckError || !userExists) {
        Logger.warn(`⚠️ Utilisateur ${userId} n'existe pas encore en base. Mise à jour ignorée.`);
        return false;
      }

      // Appeler la fonction PostgreSQL pour recalculer et mettre à jour
      const { error } = await this.supabase
        .rpc('update_user_stats', { target_user_id: userId });

      if (error) {
        Logger.error('❌ Erreur mise à jour statistiques:', error);
        return false;
      }

      Logger.debug(`✅ Statistiques mises à jour pour ${userId}`);
      return true;
    } catch (error) {
      Logger.error('❌ Erreur service mise à jour statistiques:', error);
      return false;
    }
  }

  /**
   * Créer des statistiques par défaut pour un nouvel utilisateur
   */
  static async createDefaultStats(userId: string): Promise<UserStatsDisplay | null> {
    try {
      Logger.debug(`➕ Création des statistiques par défaut pour: ${userId}`);

      // Vérifier d'abord que l'utilisateur existe dans la table users
      const { data: userExists, error: userCheckError } = await this.supabase
        .from('users')
        .select('id')
        .eq('id', userId)
        .single();

      if (userCheckError || !userExists) {
        Logger.warn(`⚠️ Utilisateur ${userId} n'existe pas encore en base. Retour des stats par défaut temporaires.`);
        
        // Retourner des statistiques par défaut sans les persister
        const displayStats: UserStatsDisplay = {
          totalReports: 0,
          totalConfirmations: 0,
          recentReports: 0,
          rank: 1,
          level: 1,
          badges: [],
          points: 0,
          streakDays: 0
        };

        Logger.debug(`✅ Statistiques par défaut temporaires créées pour ${userId}`);
        return displayStats;
      }

      const defaultStats = {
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
      };

      const { data, error } = await this.supabase
        .from('user_stats')
        .insert(defaultStats)
        .select()
        .single();

      if (error) {
        Logger.error('❌ Erreur création statistiques par défaut:', error);
        
        // Gestion spécifique des erreurs
        if (error.code === '42501') {
          Logger.error('🚨 ERREUR RLS (Row Level Security) - Politiques de sécurité incompatibles avec Clerk');
          throw new Error('Erreur RLS: Les politiques de sécurité de la base de données empêchent la création des statistiques. Veuillez exécuter le script de correction RLS.');
        } else if (error.code === '23503') {
          Logger.warn(`⚠️ Contrainte de clé étrangère violée pour ${userId}. L'utilisateur n'existe peut-être pas encore.`);
          throw new Error('Contrainte FK: L\'utilisateur doit être créé avant ses statistiques');
        } else {
          Logger.error('❌ Erreur inattendue lors de la création des statistiques:', error);
          throw new Error(`Erreur création statistiques: ${error.message || error.code || 'Erreur inconnue'}`);
        }
      }

      // Convertir au format d'affichage
      const displayStats: UserStatsDisplay = {
        totalReports: 0,
        totalConfirmations: 0,
        recentReports: 0,
        rank: 1,
        level: 1,
        badges: [],
        points: 0,
        streakDays: 0
      };

      Logger.debug(`✅ Statistiques par défaut créées pour ${userId}`);
      return displayStats;
    } catch (error) {
      Logger.error('❌ Erreur création statistiques par défaut:', error);
      return null;
    }
  }

  /**
   * Calculer les statistiques en temps réel (sans les sauvegarder)
   */
  static async calculateUserStats(userId: string): Promise<UserStatsDisplay | null> {
    try {
      Logger.debug(`🧮 Calcul des statistiques en temps réel pour: ${userId}`);

      if (!userId) {
        Logger.error('❌ ID utilisateur requis');
        return null;
      }

      // Appeler la fonction PostgreSQL pour calculer les statistiques
      const { data, error } = await this.supabase
        .rpc('calculate_user_stats', { target_user_id: userId });

      if (error) {
        Logger.error('❌ Erreur calcul statistiques:', error);
        return null;
      }

      // Convertir au format d'affichage
      const displayStats: UserStatsDisplay = {
        totalReports: data.totalReports || 0,
        totalConfirmations: data.totalConfirmations || 0,
        recentReports: data.recentReports || 0,
        rank: data.rank || 1,
        level: data.level || 1,
        badges: [],
        points: data.points || 0,
        streakDays: 0
      };

      Logger.debug(`✅ Statistiques calculées pour ${userId}:`, displayStats);
      return displayStats;
    } catch (error) {
      Logger.error('❌ Erreur calcul statistiques:', error);
      return null;
    }
  }

  /**
   * Mettre à jour l'activité d'un utilisateur (streak, dernière connexion)
   */
  static async updateUserActivity(userId: string): Promise<boolean> {
    try {
      Logger.debug(`📅 Mise à jour de l'activité pour: ${userId}`);

      if (!userId) {
        Logger.error('❌ ID utilisateur requis');
        return false;
      }

      // Récupérer les statistiques actuelles
      const { data: currentStats } = await this.supabase
        .from('user_stats')
        .select('last_activity_date, streak_days')
        .eq('user_id', userId)
        .single();

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      let newStreakDays = 1;

      if (currentStats?.last_activity_date) {
        const lastActivity = new Date(currentStats.last_activity_date);
        const lastActivityDate = new Date(lastActivity.getFullYear(), lastActivity.getMonth(), lastActivity.getDate());
        
        const daysDiff = Math.floor((today.getTime() - lastActivityDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysDiff === 0) {
          // Même jour, garder le streak actuel
          newStreakDays = currentStats.streak_days || 1;
        } else if (daysDiff === 1) {
          // Jour suivant, incrémenter le streak
          newStreakDays = (currentStats.streak_days || 0) + 1;
        } else {
          // Gap dans l'activité, reset le streak
          newStreakDays = 1;
        }
      }

      // Mettre à jour l'activité
      const { error } = await this.supabase
        .from('user_stats')
        .update({
          last_activity_date: now.toISOString(),
          streak_days: newStreakDays
        })
        .eq('user_id', userId);

      if (error) {
        Logger.error('❌ Erreur mise à jour activité:', error);
        return false;
      }

      Logger.debug(`✅ Activité mise à jour pour ${userId} - Streak: ${newStreakDays} jours`);
      return true;
    } catch (error) {
      Logger.error('❌ Erreur service mise à jour activité:', error);
      return false;
    }
  }

  /**
   * Ajouter un badge à un utilisateur
   */
  static async addBadge(userId: string, badgeName: string): Promise<boolean> {
    try {
      Logger.debug(`🏆 Ajout du badge "${badgeName}" pour: ${userId}`);

      if (!userId || !badgeName) {
        Logger.error('❌ ID utilisateur et nom du badge requis');
        return false;
      }

      // Récupérer les badges actuels
      const { data: currentStats } = await this.supabase
        .from('user_stats')
        .select('badges')
        .eq('user_id', userId)
        .single();

      const currentBadges = Array.isArray(currentStats?.badges) ? currentStats.badges : [];
      
      // Vérifier si le badge n'existe pas déjà
      if (currentBadges.includes(badgeName)) {
        Logger.debug(`⚠️ Badge "${badgeName}" déjà possédé par ${userId}`);
        return true;
      }

      // Ajouter le nouveau badge
      const newBadges = [...currentBadges, badgeName];

      const { error } = await this.supabase
        .from('user_stats')
        .update({ badges: newBadges })
        .eq('user_id', userId);

      if (error) {
        Logger.error('❌ Erreur ajout badge:', error);
        return false;
      }

      Logger.debug(`✅ Badge "${badgeName}" ajouté pour ${userId}`);
      return true;
    } catch (error) {
      Logger.error('❌ Erreur service ajout badge:', error);
      return false;
    }
  }

  /**
   * Récupérer le classement global des utilisateurs
   */
  static async getGlobalRanking(limit: number = 10): Promise<UserStatsDisplay[]> {
    try {
      Logger.debug(`🏆 Récupération du classement global (top ${limit})`);

      const { data, error } = await this.supabase
        .from('user_stats')
        .select(`
          *,
          users!inner(
            first_name,
            last_name,
            image_url
          )
        `)
        .order('points', { ascending: false })
        .limit(limit);

      if (error) {
        Logger.error('❌ Erreur récupération classement:', error);
        return [];
      }

      const ranking = data.map((stats: any, index: number) => ({
        totalReports: stats.total_reports || 0,
        totalConfirmations: stats.total_confirmations || 0,
        recentReports: stats.recent_reports || 0,
        rank: index + 1,
        level: stats.user_level || 1,
        badges: Array.isArray(stats.badges) ? stats.badges : [],
        points: stats.points || 0,
        streakDays: stats.streak_days || 0,
        // Informations utilisateur
        userName: `${stats.users.first_name || 'Utilisateur'} ${(stats.users.last_name || '').charAt(0)}.`,
        userImage: stats.users.image_url
      }));

      Logger.debug(`✅ Classement récupéré: ${ranking.length} utilisateurs`);
      return ranking;
    } catch (error) {
      Logger.error('❌ Erreur service classement:', error);
      return [];
    }
  }
}
