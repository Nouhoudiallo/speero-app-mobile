/**
 * Service de signalements 100% Cloud avec Supabase
 * Plus de stockage local - tout passe par Supabase directement
 */
import { getCategoryNumericId, getCategoryStringId } from '../utils/categoryUtils';
import Logger from '../utils/logger';
import { SupabaseService } from './supabaseService';

export interface CloudReport {
  id: string;
  title: string;
  description: string;
  category_id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  status: 'pending' | 'confirmed' | 'resolved' | 'rejected';
  severity: 'low' | 'medium' | 'high' | 'critical';
  created_at: string;
  updated_at: string;
  confirmation_count?: number;
  is_confirmed_by_user?: boolean;
}

export interface CloudConfirmation {
  id: string;
  report_id: string;
  user_id: string;
  confirmed_at: string;
  device_id?: string;
  platform?: string;
}

export class CloudReportService {
  private static supabase = (SupabaseService as any).getClient();

  /**
   * Créer un nouveau signalement directement dans Supabase
   */
  static async createReport(reportData: {
    title: string;
    description: string;
    category_id: string;
    latitude: number;
    longitude: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }, userId: string): Promise<CloudReport | null> {
    try {
      Logger.debug('☁️ Création signalement cloud...');

      if (!userId) {
        Logger.error('❌ ID utilisateur requis');
        return null;
      }

      const { data, error } = await this.supabase
        .from('reports')
        .insert({
          title: reportData.title,
          description: reportData.description,
          category_id: getCategoryNumericId(reportData.category_id), // Convertir vers ID numérique
          user_id: userId,
          latitude: reportData.latitude,
          longitude: reportData.longitude,
          severity: reportData.severity,
          status: 'pending'
        })
        .select()
        .single();

      if (error) {
        Logger.error('❌ Erreur création signalement:', error);
        return null;
      }

      Logger.debug('✅ Signalement créé:', data.id);
      return data as CloudReport;
    } catch (error) {
      Logger.error('❌ Erreur création signalement:', error);
      return null;
    }
  }

  /**
   * Récupérer les signalements depuis Supabase - FILTRÉS PAR UTILISATEUR
   */
  static async getReports(filters?: {
    category?: string;
    status?: string;
    limit?: number;
    allUsers?: boolean; // Nouveau: permet de récupérer tous les signalements si spécifié
  }, userId?: string): Promise<CloudReport[]> {
    try {
      Logger.debug('☁️ Récupération signalements cloud...');

      let query = this.supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });

      // FILTRAGE PAR UTILISATEUR - CRITIQUE POUR LA SÉCURITÉ
      if (userId && !filters?.allUsers) {
        Logger.debug(`🔒 Filtrage par utilisateur: ${userId}`);
        query = query.eq('user_id', userId);
      }

      if (filters?.category) {
        query = query.eq('category_id', filters.category);
      }

      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      if (filters?.limit) {
        query = query.limit(filters.limit);
      }

      const { data, error } = await query;

      if (error) {
        Logger.error('❌ Erreur récupération signalements:', error);
        return [];
      }

      // Vérifier si l'utilisateur a confirmé chaque signalement et compter les confirmations
      const reportsWithConfirmation = await Promise.all(
        (data || []).map(async (report: any) => {
          let is_confirmed_by_user = false;
          let confirmation_count = 0;
          
          // Compter les confirmations pour ce signalement
          const { count } = await this.supabase
            .from('report_confirmations')
            .select('*', { count: 'exact', head: true })
            .eq('report_id', report.id);

          confirmation_count = count || 0;

          // Vérifier si l'utilisateur connecté a confirmé ce signalement (seulement si userId fourni)
          if (userId) {
            const { data: confirmation } = await this.supabase
              .from('report_confirmations')
              .select('id')
              .eq('report_id', report.id)
              .eq('user_id', userId)
              .single();
            
            is_confirmed_by_user = !!confirmation;
          }

          return {
            ...report,
            category_id: getCategoryStringId(report.category_id), // Convertir l'ID numérique en string
            confirmation_count,
            is_confirmed_by_user
          } as CloudReport;
        })
      );

      Logger.debug(`✅ ${reportsWithConfirmation.length} signalements récupérés (utilisateur: ${userId ? 'filtré' : 'tous'})`);
      return reportsWithConfirmation;
    } catch (error) {
      Logger.error('❌ Erreur récupération signalements:', error);
      return [];
    }
  }

  /**
   * Récupérer TOUS les signalements (pour la carte et vue globale)
   */
  static async getAllReports(filters?: {
    category?: string;
    status?: string;
    limit?: number;
  }, userId?: string): Promise<CloudReport[]> {
    try {
      Logger.debug('☁️ Récupération de TOUS les signalements...');
      // Passer userId pour obtenir les informations de confirmation même pour tous les signalements
      return await this.getReports({ ...filters, allUsers: true }, userId);
    } catch (error) {
      Logger.error('❌ Erreur récupération signalements globaux:', error);
      return [];
    }
  }

  /**
   * Confirmer un signalement directement dans Supabase
   */
  static async confirmReport(reportId: string, userId: string): Promise<{
    success: boolean;
    alreadyConfirmed?: boolean;
    error?: string;
  }> {
    try {
      Logger.debug(`☁️ Service: Confirmation signalement cloud: ${reportId} par ${userId}`);

      if (!userId) {
        Logger.error('❌ ID utilisateur requis');
        return { success: false, error: 'ID utilisateur requis' };
      }

      // Vérifier si déjà confirmé
      const { data: existingConfirmation } = await this.supabase
        .from('report_confirmations')
        .select('id')
        .eq('report_id', reportId)
        .eq('user_id', userId)
        .single();

      if (existingConfirmation) {
        Logger.debug(`⚠️ Service: Utilisateur ${userId} a déjà confirmé le signalement ${reportId}`);
        return { success: false, alreadyConfirmed: true };
      }

      // Insérer la confirmation
      const { error } = await this.supabase
        .from('report_confirmations')
        .insert({
          report_id: reportId,
          user_id: userId,
          device_id: await this.getDeviceId(),
          platform: this.getPlatform()
        });

      if (error) {
        Logger.error('❌ Erreur confirmation:', error);
        return { success: false, error: error.message };
      }

      Logger.debug(`✅ Signalement confirmé: ${reportId}`);
      return { success: true };
    } catch (error) {
      Logger.error('❌ Erreur confirmation signalement:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Erreur inconnue' };
    }
  }

  /**
   * Récupérer les confirmations d'un signalement
   */
  static async getReportConfirmations(reportId: string): Promise<CloudConfirmation[]> {
    try {
      const { data, error } = await this.supabase
        .from('report_confirmations')
        .select(`
          *,
          users(id, firstName, lastName)
        `)
        .eq('report_id', reportId)
        .order('confirmed_at', { ascending: false });

      if (error) {
        Logger.error('❌ Erreur récupération confirmations:', error);
        return [];
      }

      return data as CloudConfirmation[];
    } catch (error) {
      Logger.error('❌ Erreur récupération confirmations:', error);
      return [];
    }
  }

  /**
   * Supprimer un signalement (si l'utilisateur en est l'auteur)
   */
  static async deleteReport(reportId: string, userId: string): Promise<boolean> {
    try {
      Logger.debug(`☁️ Suppression signalement cloud: ${reportId}`);

      if (!userId) {
        Logger.error('❌ ID utilisateur requis');
        return false;
      }

      const { error } = await this.supabase
        .from('reports')
        .delete()
        .eq('id', reportId)
        .eq('user_id', userId); // Seulement ses propres signalements

      if (error) {
        Logger.error('❌ Erreur suppression signalement:', error);
        return false;
      }

      Logger.debug(`✅ Signalement supprimé: ${reportId}`);
      return true;
    } catch (error) {
      Logger.error('❌ Erreur suppression signalement:', error);
      return false;
    }
  }

  /**
   * Statistiques utilisateur depuis le cloud
   */
  static async getUserStats(userId: string): Promise<{
    totalReports: number;
    totalConfirmations: number;
    recentReports: number;
  }> {
    try {
      if (!userId) {
        return { totalReports: 0, totalConfirmations: 0, recentReports: 0 };
      }

      // Compter les signalements de l'utilisateur
      const { count: totalReports } = await this.supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      // Compter les confirmations de l'utilisateur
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

      return {
        totalReports: totalReports || 0,
        totalConfirmations: totalConfirmations || 0,
        recentReports: recentReports || 0
      };
    } catch (error) {
      Logger.error('❌ Erreur récupération statistiques:', error);
      return { totalReports: 0, totalConfirmations: 0, recentReports: 0 };
    }
  }

  /**
   * Statistiques globales de l'application
   */
  static async getGlobalStats(): Promise<{
    totalReports: number;
    totalUsers: number;
    totalConfirmations: number;
    reportsToday: number;
    activeReports: number;
    resolvedReports: number;
  }> {
    try {
      Logger.debug('☁️ Récupération statistiques globales...');

      // Compter tous les signalements
      const { count: totalReports } = await this.supabase
        .from('reports')
        .select('*', { count: 'exact', head: true });

      // Compter tous les utilisateurs (approximatif via les signalements uniques)
      const { data: uniqueUsers } = await this.supabase
        .from('reports')
        .select('user_id')
        .neq('user_id', null);

      const totalUsers = new Set(uniqueUsers?.map((u: any) => u.user_id)).size;

      // Compter toutes les confirmations
      const { count: totalConfirmations } = await this.supabase
        .from('report_confirmations')
        .select('*', { count: 'exact', head: true });

      // Signalements d'aujourd'hui
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const { count: reportsToday } = await this.supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', today.toISOString());

      // Signalements actifs
      const { count: activeReports } = await this.supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      // Signalements résolus
      const { count: resolvedReports } = await this.supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'resolved');

      const stats = {
        totalReports: totalReports || 0,
        totalUsers: totalUsers || 0,
        totalConfirmations: totalConfirmations || 0,
        reportsToday: reportsToday || 0,
        activeReports: activeReports || 0,
        resolvedReports: resolvedReports || 0
      };

      Logger.debug('✅ Statistiques globales récupérées:', stats);
      return stats;
    } catch (error) {
      Logger.error('❌ Erreur récupération statistiques globales:', error);
      return { 
        totalReports: 0, 
        totalUsers: 0, 
        totalConfirmations: 0, 
        reportsToday: 0, 
        activeReports: 0, 
        resolvedReports: 0 
      };
    }
  }

  /**
   * Obtenir l'ID du dispositif (simulé pour compatibilité)
   */
  private static async getDeviceId(): Promise<string> {
    // Génération d'un ID de device simple basé sur les capacités de la plateforme
    try {
      const timestamp = Date.now().toString();
      const randomPart = Math.random().toString(36).substring(2, 15);
      return `device_${timestamp}_${randomPart}`;
    } catch (error) {
      Logger.error('Erreur génération device ID:', error);
      return 'device_unknown';
    }
  }

  /**
   * Obtenir la plateforme actuelle
   */
  private static getPlatform(): string {
    try {
      // La contrainte DB accepte seulement 'ios' et 'android'
      
      // Détection via les variables d'environnement React Native
      if (typeof window !== 'undefined') {
        // Cas web - on utilise android par défaut
        return 'android';
      }
      
      // Détection via l'user agent si disponible
      if (typeof navigator !== 'undefined' && navigator.userAgent) {
        const userAgent = navigator.userAgent.toLowerCase();
        if (userAgent.includes('iphone') || userAgent.includes('ipad') || userAgent.includes('ios')) {
          return 'ios';
        }
        if (userAgent.includes('android')) {
          return 'android';
        }
      }
      
      // Essayer d'importer Platform de React Native (si disponible)
      try {
        const { Platform } = require('react-native');
        if (Platform.OS === 'ios') return 'ios';
        if (Platform.OS === 'android') return 'android';
      } catch (e) {
        // React Native Platform non disponible
      }
      
      // Valeur par défaut sûre
      return 'android';
    } catch (error) {
      Logger.error('Erreur détection plateforme:', error);
      return 'android';
    }
  }
}
