/**
 * Service de gestion des utilisateurs 100% Cloud
 * Remplace tous les services utilisateur locaux
 */
import { SupabaseService } from './supabaseService';

export interface CloudUser {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  image_url?: string;
  phone_number?: string;
  username?: string;
  points?: number;
  level?: number;
  experience?: number;
  bio?: string;
  date_of_birth?: string;
  gender?: string;
  city?: string;
  country?: string;
  has_completed_onboarding?: boolean;
  created_at: string;
  updated_at: string;
  device_id?: string;
  platform?: string;
}

export interface UserStats {
  totalReports: number;
  totalConfirmations: number;
  recentReports: number;
  joinedAt: string;
  lastActivity: string;
}

export class CloudUserService {
  private static supabase = (SupabaseService as any).getClient();

  /**
   * Créer ou mettre à jour le profil utilisateur dans Supabase
   */
  static async createOrUpdateUser(userData: {
    id: string;
    email: string;
    first_name?: string;
    last_name?: string;
    image_url?: string;
    phone_number?: string;
    username?: string;
  }): Promise<CloudUser> {
    try {
      console.log('[CloudUserService] Creating/updating user:', userData);
      
      const { data, error } = await CloudUserService.supabase
        .from('users')
        .upsert({
          id: userData.id,
          email: userData.email,
          first_name: userData.first_name,
          last_name: userData.last_name,
          image_url: userData.image_url,
          phone_number: userData.phone_number,
          username: userData.username,
          updated_at: new Date().toISOString()
        }, { 
          onConflict: 'id',
          ignoreDuplicates: false 
        })
        .select()
        .single();

      if (error) {
        console.error('[CloudUserService] Error creating/updating user:', error);
        throw error;
      }

      console.log('[CloudUserService] User created/updated successfully:', data);
      return data;
    } catch (error) {
      console.error('[CloudUserService] Failed to create/update user:', error);
      throw error;
    }
  }

  /**
   * Récupérer le profil utilisateur
   */
  static async getUserProfile(userId: string): Promise<CloudUser | null> {
    try {
      console.log(`☁️ Récupération profil utilisateur: ${userId}`);

      const { data, error } = await CloudUserService.supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        // Distinguer les types d'erreur
        if (error.code === 'PGRST116') {
          // Utilisateur inexistant (normal pour un nouvel utilisateur)
          console.log(`📝 Utilisateur ${userId} n'existe pas encore`);
          return null;
        } else {
          // Erreur réseau ou autre
          console.error('❌ Erreur DB récupération utilisateur:', error);
          throw error; // Propager l'erreur au lieu de retourner null
        }
      }

      console.log(`✅ Utilisateur ${userId} trouvé en base`);
      return data as CloudUser;
    } catch (error) {
      // Si c'est déjà une erreur propagée, la relancer
      if (error instanceof Error && error.message.includes('Erreur DB')) {
        throw error;
      }
      console.error('❌ Erreur technique récupération utilisateur:', error);
      throw new Error(`Impossible de récupérer l'utilisateur: ${error}`);
    }
  }

  /**
   * Mettre à jour le profil utilisateur
   */
  static async updateUserProfile(userId: string, updates: Partial<CloudUser>): Promise<boolean> {
    try {
      console.log(`☁️ Mise à jour profil utilisateur: ${userId}`);

      const { error } = await CloudUserService.supabase
        .from('users')
        .update({
          ...updates,
          last_login: new Date().toISOString()
        })
        .eq('id', userId);

      if (error) {
        console.error('❌ Erreur mise à jour utilisateur:', error);
        return false;
      }

      console.log('✅ Profil utilisateur mis à jour');
      return true;
    } catch (error) {
      console.error('❌ Erreur mise à jour utilisateur:', error);
      return false;
    }
  }

  /**
   * Obtenir les statistiques détaillées de l'utilisateur
   */
  static async getUserStats(userId: string): Promise<UserStats | null> {
    try {
      console.log(`☁️ Récupération statistiques utilisateur: ${userId}`);

      // Récupérer les informations de base
      const { data: user } = await CloudUserService.supabase
        .from('users')
        .select('created_at, last_login')
        .eq('id', userId)
        .single();

      // Compter les signalements de l'utilisateur
      const { count: totalReports } = await CloudUserService.supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      // Compter les confirmations de l'utilisateur
      const { count: totalConfirmations } = await CloudUserService.supabase
        .from('report_confirmations')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      // Signalements récents (7 derniers jours)
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      
      const { count: recentReports } = await CloudUserService.supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', weekAgo.toISOString());

      return {
        totalReports: totalReports || 0,
        totalConfirmations: totalConfirmations || 0,
        recentReports: recentReports || 0,
        joinedAt: user?.created_at || new Date().toISOString(),
        lastActivity: user?.last_login || new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Erreur récupération statistiques:', error);
      return null;
    }
  }

  /**
   * Récupérer la liste des utilisateurs actifs (pour l'admin)
   */
  static async getActiveUsers(limit: number = 20): Promise<CloudUser[]> {
    try {
      console.log('☁️ Récupération utilisateurs actifs...');

      const { data, error } = await CloudUserService.supabase
        .from('users')
        .select('*')
        .order('last_login', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('❌ Erreur récupération utilisateurs actifs:', error);
        return [];
      }

      return data as CloudUser[];
    } catch (error) {
      console.error('❌ Erreur récupération utilisateurs actifs:', error);
      return [];
    }
  }

  /**
   * Supprimer un utilisateur et toutes ses données
   */
  static async deleteUser(userId: string): Promise<boolean> {
    try {
      console.log(`☁️ Suppression utilisateur: ${userId}`);

      // Les suppressions en cascade sont gérées par les contraintes de la DB
      const { error } = await CloudUserService.supabase
        .from('users')
        .delete()
        .eq('id', userId);

      if (error) {
        console.error('❌ Erreur suppression utilisateur:', error);
        return false;
      }

      console.log('✅ Utilisateur supprimé');
      return true;
    } catch (error) {
      console.error('❌ Erreur suppression utilisateur:', error);
      return false;
    }
  }

  /**
   * Enregistrer l'activité de l'utilisateur (connexion, action, etc.)
   */
  static async recordUserActivity(userId: string, activityType: 'login' | 'report_created' | 'report_confirmed' | 'profile_updated'): Promise<void> {
    try {
      // Mettre à jour simplement le last_login pour toute activité
      await CloudUserService.supabase
        .from('users')
        .update({ last_login: new Date().toISOString() })
        .eq('id', userId);

      console.log(`📊 Activité enregistrée: ${activityType} pour ${userId}`);
    } catch (error) {
      console.error('❌ Erreur enregistrement activité:', error);
    }
  }

  /**
   * Obtenir l'utilisateur actuellement connecté
   */
  static async getCurrentUser(): Promise<CloudUser | null> {
    try {
      const { data: { user } } = await CloudUserService.supabase.auth.getUser();
      if (!user) return null;

      return await this.getUserProfile(user.id);
    } catch (error) {
      console.error('❌ Erreur récupération utilisateur actuel:', error);
      return null;
    }
  }

  /**
   * Marquer l'onboarding comme terminé pour un utilisateur
   */
  static async completeOnboarding(userId: string): Promise<boolean> {
    try {
      console.log(`🎯 Marquage onboarding terminé: ${userId}`);

      const { error } = await CloudUserService.supabase
        .from('users')
        .update({ 
          has_completed_onboarding: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);

      if (error) {
        console.error('❌ Erreur marquage onboarding:', error);
        return false;
      }

      console.log('✅ Onboarding marqué comme terminé');
      return true;
    } catch (error) {
      console.error('❌ Erreur marquage onboarding:', error);
      return false;
    }
  }

  /**
   * Vérifier si un utilisateur a terminé son onboarding
   */
  static async hasCompletedOnboarding(userId: string): Promise<boolean> {
    try {
      const { data, error } = await CloudUserService.supabase
        .from('users')
        .select('has_completed_onboarding')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('❌ Erreur vérification onboarding:', error);
        return false;
      }

      return data?.has_completed_onboarding || false;
    } catch (error) {
      console.error('❌ Erreur vérification onboarding:', error);
      return false;
    }
  }
}
