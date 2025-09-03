import { getDatabase } from '../db/database';
import { SupabaseService } from './supabaseService';

export interface ReportConfirmation {
  id?: number;
  reportId: string;
  userId: string;
  confirmedAt: string;
  deviceId?: string;
  platform?: string;
}

export class ReportConfirmationService {
  
  /**
   * S'assurer que la table report_confirmations existe
   */
  private static ensureTableExists(): void {
    try {
      const db = getDatabase();
      
      // Vérifier si la table existe déjà
      const tableExists = db.getFirstSync(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='report_confirmations'
      `);
      
      if (!tableExists) {
        console.log('Création de la table report_confirmations...');
        
        // Créer la table si elle n'existe pas
        db.execSync(`
          CREATE TABLE report_confirmations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            report_id TEXT NOT NULL,
            user_id TEXT NOT NULL,
            confirmed_at TEXT NOT NULL DEFAULT (datetime('now')),
            device_id TEXT,
            platform TEXT,
            synced_to_cloud INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            UNIQUE(report_id, user_id),
            FOREIGN KEY(user_id) REFERENCES users(id)
          )
        `);
        
        console.log('✅ Table report_confirmations créée avec succès');
      }
    } catch (error) {
      console.error('❌ Erreur lors de la création de la table report_confirmations:', error);
      throw error;
    }
  }
  
  /**
   * Confirmer un signalement
   */
  static async confirmReport(reportId: string, userId: string): Promise<boolean> {
    try {
      // S'assurer que la table existe
      this.ensureTableExists();
      
      const db = getDatabase();
      const now = new Date().toISOString();
      
      // Vérifier si l'utilisateur a déjà confirmé ce signalement
      const existingConfirmation = db.getFirstSync(`
        SELECT id FROM report_confirmations 
        WHERE report_id = ? AND user_id = ?
      `, [reportId, userId]);
      
      if (existingConfirmation) {
        console.log('Signalement déjà confirmé par cet utilisateur');
        return false;
      }
      
      // Ajouter la confirmation locale
      const result = db.runSync(`
        INSERT INTO report_confirmations (report_id, user_id, confirmed_at)
        VALUES (?, ?, ?)
      `, [reportId, userId, now]);
      
      if (result.changes > 0) {
        console.log(`✅ Confirmation ajoutée localement pour le signalement ${reportId}`);
        
        // Synchroniser vers le cloud si possible
        try {
          await this.syncConfirmationToCloud(reportId, userId, now);
        } catch (syncError) {
          console.warn('Erreur sync confirmation vers cloud:', syncError);
          // La confirmation locale reste valide même si la sync échoue
        }
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Erreur lors de la confirmation du signalement:', error);
      return false;
    }
  }
  
  /**
   * Obtenir le nombre de confirmations pour un signalement
   */
  static getConfirmationCount(reportId: string): number {
    try {
      // S'assurer que la table existe
      this.ensureTableExists();
      
      const db = getDatabase();
      const result = db.getFirstSync(`
        SELECT COUNT(*) as count 
        FROM report_confirmations 
        WHERE report_id = ?
      `, [reportId]) as any;
      
      return result?.count || 0;
    } catch (error) {
      console.error('Erreur lors du comptage des confirmations:', error);
      return 0;
    }
  }
  
  /**
   * Vérifier si un utilisateur a confirmé un signalement
   */
  static hasUserConfirmed(reportId: string, userId: string): boolean {
    try {
      // S'assurer que la table existe
      this.ensureTableExists();
      
      const db = getDatabase();
      const result = db.getFirstSync(`
        SELECT id FROM report_confirmations 
        WHERE report_id = ? AND user_id = ?
      `, [reportId, userId]);
      
      return !!result;
    } catch (error) {
      console.error('Erreur lors de la vérification de confirmation:', error);
      return false;
    }
  }
  
  /**
   * Obtenir toutes les confirmations pour un signalement
   */
  static getReportConfirmations(reportId: string): ReportConfirmation[] {
    try {
      // S'assurer que la table existe
      this.ensureTableExists();
      
      const db = getDatabase();
      const confirmations = db.getAllSync(`
        SELECT rc.*, u.first_name, u.last_name, u.username 
        FROM report_confirmations rc
        LEFT JOIN users u ON rc.user_id = u.id
        WHERE rc.report_id = ?
        ORDER BY rc.confirmed_at DESC
      `, [reportId]) as any[];
      
      return confirmations.map(c => ({
        id: c.id,
        reportId: c.report_id,
        userId: c.user_id,
        confirmedAt: c.confirmed_at,
        deviceId: c.device_id,
        platform: c.platform,
        user: {
          firstName: c.first_name,
          lastName: c.last_name,
          username: c.username
        }
      }));
    } catch (error) {
      console.error('Erreur lors de la récupération des confirmations:', error);
      return [];
    }
  }
  
  /**
   * Synchroniser une confirmation vers le cloud
   */
  private static async syncConfirmationToCloud(
    reportId: string, 
    userId: string, 
    confirmedAt: string
  ): Promise<boolean> {
    try {
      // Utiliser le service Supabase pour synchroniser
      const supabase = (SupabaseService as any).getClient();
      
      const { error } = await supabase
        .from('report_confirmations')
        .insert({
          report_id: reportId,
          user_id: userId,
          confirmed_at: confirmedAt,
          device_id: await (SupabaseService as any).getDeviceId(),
          platform: (SupabaseService as any).getPlatform()
        });
      
      if (error) {
        console.error('Erreur sync confirmation vers cloud:', error);
        return false;
      }
      
      console.log('✅ Confirmation synchronisée vers le cloud');
      return true;
    } catch (error) {
      console.error('Erreur lors de la sync confirmation:', error);
      return false;
    }
  }
  
  /**
   * Synchroniser toutes les confirmations non synchronisées vers le cloud
   */
  static async syncAllConfirmationsToCloud(userId: string): Promise<boolean> {
    try {
      // S'assurer que la table existe
      this.ensureTableExists();
      
      const db = getDatabase();
      
      // Récupérer les confirmations non synchronisées de cet utilisateur
      const unsynced = db.getAllSync(`
        SELECT * FROM report_confirmations 
        WHERE user_id = ? AND synced_to_cloud != 1
      `, [userId]) as any[];
      
      let successCount = 0;
      
      for (const confirmation of unsynced) {
        const success = await this.syncConfirmationToCloud(
          confirmation.report_id,
          confirmation.user_id,
          confirmation.confirmed_at
        );
        
        if (success) {
          // Marquer comme synchronisé
          db.runSync(`
            UPDATE report_confirmations 
            SET synced_to_cloud = 1 
            WHERE id = ?
          `, [confirmation.id]);
          successCount++;
        }
      }
      
      console.log(`✅ ${successCount}/${unsynced.length} confirmations synchronisées vers le cloud`);
      return successCount === unsynced.length;
    } catch (error) {
      console.error('Erreur lors de la sync de toutes les confirmations:', error);
      return false;
    }
  }
  
  /**
   * Synchroniser les confirmations depuis le cloud
   */
  static async syncConfirmationsFromCloud(reportId?: string): Promise<boolean> {
    try {
      // S'assurer que la table existe
      this.ensureTableExists();
      
      const supabase = (SupabaseService as any).getClient();
      let query = supabase.from('report_confirmations').select('*');
      
      if (reportId) {
        query = query.eq('report_id', reportId);
      }
      
      const { data: cloudConfirmations, error } = await query;
      
      if (error) {
        console.error('Erreur lors de la récupération des confirmations cloud:', error);
        return false;
      }
      
      if (!cloudConfirmations || cloudConfirmations.length === 0) {
        return true;
      }
      
      const db = getDatabase();
      let syncedCount = 0;
      
      for (const cloudConfirmation of cloudConfirmations) {
        try {
          // Vérifier si la confirmation existe déjà localement
          const existing = db.getFirstSync(`
            SELECT id FROM report_confirmations 
            WHERE report_id = ? AND user_id = ? AND confirmed_at = ?
          `, [
            cloudConfirmation.report_id,
            cloudConfirmation.user_id,
            cloudConfirmation.confirmed_at
          ]);
          
          if (!existing) {
            // Insérer la nouvelle confirmation
            db.runSync(`
              INSERT INTO report_confirmations (
                report_id, user_id, confirmed_at, synced_to_cloud
              ) VALUES (?, ?, ?, 1)
            `, [
              cloudConfirmation.report_id,
              cloudConfirmation.user_id,
              cloudConfirmation.confirmed_at
            ]);
            syncedCount++;
          }
        } catch (insertError) {
          console.error('Erreur lors de l\'insertion de confirmation:', insertError);
        }
      }
      
      console.log(`✅ ${syncedCount} nouvelles confirmations synchronisées depuis le cloud`);
      return true;
    } catch (error) {
      console.error('Erreur lors de la sync confirmations depuis cloud:', error);
      return false;
    }
  }
}
