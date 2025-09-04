/**
 * Service de migration vers l'architecture 100% Cloud
 * Permet de transférer les données locales vers Supabase
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CloudReportService } from './cloudReportService';

export interface MigrationResult {
  success: boolean;
  migratedReports: number;
  migratedConfirmations: number;
  errors: string[];
}

export class CloudMigrationService {
    /**
   * Effectuer la migration complète vers le cloud
   */
  static async performFullMigration(userId: string): Promise<{
    success: boolean;
    migratedUsers: number;
    migratedReports: number;
    migratedConfirmations: number;
    errors: string[];
  }> {
    console.log('🚀 Début migration cloud complète...');
    
    const result = {
      success: false,
      migratedUsers: 0,
      migratedReports: 0,
      migratedConfirmations: 0,
      errors: [] as string[]
    };

    if (!userId) {
      result.errors.push('ID utilisateur requis pour la migration');
      return result;
    }

    try {
      // 1. Migrer les signalements locaux (si vous en avez)
      const localReports = await this.getLocalReports();
      for (const report of localReports) {
        try {
          const cloudReport = await CloudReportService.createReport({
            title: report.title,
            description: report.description,
            category_id: report.categoryId || '1',
            latitude: report.latitude || 0,
            longitude: report.longitude || 0,
            severity: report.severity || 'medium'
          }, userId);

          if (cloudReport) {
            result.migratedReports++;
            console.log(`✅ Signalement migré: ${report.title}`);
          } else {
            result.errors.push(`Échec migration signalement: ${report.title}`);
          }
        } catch (error) {
          result.errors.push(`Erreur migration signalement ${report.title}: ${error}`);
        }
      }

      // 2. Nettoyer les données locales après migration réussie
      if (result.migratedReports > 0 && result.errors.length === 0) {
        await this.cleanupLocalData();
        console.log('🧹 Données locales nettoyées');
      }

      // 3. Marquer la migration comme terminée
      await AsyncStorage.setItem('migration_to_cloud_completed', 'true');
      await AsyncStorage.setItem('migration_date', new Date().toISOString());

      result.success = result.errors.length === 0;
      
      console.log(`🎉 Migration terminée: ${result.migratedReports} signalements migrés`);
      return result;

    } catch (error) {
      console.error('❌ Erreur lors de la migration:', error);
      result.errors.push(`Erreur générale: ${error}`);
      return result;
    }
  }

  /**
   * Vérifier si la migration a déjà été effectuée
   */
  static async isMigrationCompleted(): Promise<boolean> {
    try {
      const completed = await AsyncStorage.getItem('migration_to_cloud_completed');
      return completed === 'true';
    } catch (error) {
      return false;
    }
  }

  /**
   * Forcer une nouvelle migration (pour les tests)
   */
  static async resetMigrationStatus(): Promise<void> {
    await AsyncStorage.removeItem('migration_to_cloud_completed');
    await AsyncStorage.removeItem('migration_date');
    console.log('🔄 Statut de migration réinitialisé');
  }

  /**
   * Récupérer les signalements locaux existants
   * (Adaptez selon votre ancien système de stockage)
   */
  private static async getLocalReports(): Promise<any[]> {
    try {
      // Si vous utilisiez AsyncStorage
      const storedReports = await AsyncStorage.getItem('local_reports');
      if (storedReports) {
        return JSON.parse(storedReports);
      }

      // Si vous utilisiez SQLite/Drizzle
      // const drizzleReports = await DrizzleService.getAllReports();
      // return drizzleReports;

      return [];
    } catch (error) {
      console.error('Erreur lecture signalements locaux:', error);
      return [];
    }
  }

  /**
   * Nettoyer les données locales après migration
   */
  private static async cleanupLocalData(): Promise<void> {
    try {
      // Nettoyer AsyncStorage
      const keys = await AsyncStorage.getAllKeys();
      const keysToRemove = keys.filter(key => 
        key.startsWith('report_') || 
        key.startsWith('confirmation_') ||
        key === 'local_reports' ||
        key === 'sync_queue'
      );
      
      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
      }

      // Si vous avez une base SQLite locale, vous pouvez la supprimer ici
      // await DrizzleService.clearAllData();

      console.log(`🗑️ ${keysToRemove.length} clés locales supprimées`);
    } catch (error) {
      console.error('Erreur nettoyage données locales:', error);
    }
  }

  /**
   * Obtenir les informations sur la migration
   */
  static async getMigrationInfo(): Promise<{
    completed: boolean;
    date?: string;
    canMigrate: boolean;
  }> {
    try {
      const completed = await AsyncStorage.getItem('migration_to_cloud_completed') === 'true';
      const date = await AsyncStorage.getItem('migration_date');
      
      // Vérifier s'il y a des données à migrer
      const localReports = await this.getLocalReports();
      const canMigrate = localReports.length > 0 || !completed;

      return {
        completed,
        date: date || undefined,
        canMigrate
      };
    } catch (error) {
      return {
        completed: false,
        canMigrate: true
      };
    }
  }

  /**
   * Migration automatique silencieuse au démarrage de l'app
   */
  static async autoMigrateOnStartup(userId: string): Promise<void> {
    if (!userId) {
      console.warn('⚠️ Migration automatique ignorée: pas d\'ID utilisateur');
      return;
    }

    try {
      const migrationInfo = await this.getMigrationInfo();
      
      if (!migrationInfo.completed && migrationInfo.canMigrate) {
        console.log('🔄 Migration automatique détectée...');
        
        const result = await this.performFullMigration(userId);
        
        if (result.success) {
          console.log('✅ Migration automatique réussie');
        } else {
          console.error('❌ Échec migration automatique:', result.errors);
        }
      }
    } catch (error) {
      console.error('Erreur migration automatique:', error);
    }
  }
}
