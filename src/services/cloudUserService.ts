/**
 * Service de gestion des utilisateurs 100% Cloud
 * Remplace tous les services utilisateur locaux
 */
import { SupabaseService } from './supabaseService';

export interface CloudUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar_url?: string;
  phone?: string;
  created_at: string;
  last_login?: string;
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
    firstName: string;
    lastName: string;
    email: string;
    avatar_url?: string;
    phone?: string;
  }): Promise<CloudUser | null> {
    try {
      console.log('☁️ Création/MAJ utilisateur cloud...');

      const { data, error } = await this.supabase
        .from('users')
        .upsert({
          id: userData.id,
          firstName: userData.firstName,
          lastName: userData.lastName,
          email: userData.email,
          avatar_url: userData.avatar_url,
          phone: userData.phone,
          last_login: new Date().toISOString()
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Erreur création utilisateur:', error);
        return null;
      }

      console.log('✅ Utilisateur créé/mis à jour:', data.id);
      return data as CloudUser;
    } catch (error) {
      console.error('❌ Erreur création utilisateur:', error);
      return null;
    }
  }

  /**
   * Récupérer le profil utilisateur
   */
  static async getUserProfile(userId: string): Promise<CloudUser | null> {
    try {
      console.log(`☁️ Récupération profil utilisateur: ${userId}`);

      const { data, error } = await this.supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('❌ Erreur récupération utilisateur:', error);
        return null;
      }

      return data as CloudUser;
    } catch (error) {
      console.error('❌ Erreur récupération utilisateur:', error);
      return null;
    }
  }

  /**
   * Mettre à jour le profil utilisateur
   */
  static async updateUserProfile(userId: string, updates: Partial<CloudUser>): Promise<boolean> {
    try {
      console.log(`☁️ Mise à jour profil utilisateur: ${userId}`);

      const { error } = await this.supabase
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
      const { data: user } = await this.supabase
        .from('users')
        .select('created_at, last_login')
        .eq('id', userId)
        .single();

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

      const { data, error } = await this.supabase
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
      const { error } = await this.supabase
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
      await this.supabase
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
      const { data: { user } } = await this.supabase.auth.getUser();
      if (!user) return null;

      return await this.getUserProfile(user.id);
    } catch (error) {
      console.error('❌ Erreur récupération utilisateur actuel:', error);
      return null;
    }
  }
}
