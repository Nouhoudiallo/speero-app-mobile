import { createClient } from "@supabase/supabase-js";
import Logger from '../utils/logger';

/**
 * Service Supabase simplifié pour l'architecture 100% cloud
 * Remplace l'ancien supabaseService.ts qui dépendait de la base locale
 */
export class SupabaseService {
  private static instance: any;

  static getClient() {
    if (!this.instance) {
      const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseKey) {
        Logger.error('❌ Variables d\'environnement Supabase manquantes');
        throw new Error('Configuration Supabase incomplète');
      }

      this.instance = createClient(supabaseUrl, supabaseKey);
    }

    return this.instance;
  }

  // Test de connexion
  static async testConnection(): Promise<boolean> {
    try {
      const supabase = this.getClient();
      const { data, error } = await supabase
        .from('reports')
        .select('count', { count: 'exact', head: true });

      if (error) {
        Logger.error('Erreur test Supabase:', error);
        return false;
      }

      Logger.debug('✅ Connexion Supabase OK');
      return true;
    } catch (error) {
      Logger.error('Erreur test Supabase:', error);
      return false;
    }
  }

  // Fonctions de synchronisation désactivées pour l'architecture cloud
  static async syncReportsToCloud(userId: string): Promise<boolean> {
    Logger.warn('⚠️ Reports sync disabled - Cloud-native architecture');
    return true;
  }

  static async getReportsFromCloud(userId?: string): Promise<any[]> {
    Logger.warn('⚠️ Use CloudReportService.getReports() instead');
    return [];
  }

  static async syncUsersToCloud(): Promise<boolean> {
    Logger.warn('⚠️ Users sync disabled - Use CloudUserService instead');
    return true;
  }

  static async syncReportConfirmations(userId: string): Promise<boolean> {
    Logger.sync('🔄 Report confirmations sync - Cloud-native, no sync needed');
    return true;
  }
}

export default SupabaseService;
