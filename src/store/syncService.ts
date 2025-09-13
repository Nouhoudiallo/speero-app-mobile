import Logger from '../utils/logger';
import { CloudReport, CloudReportService } from '../services/cloudReportService';
import { CloudUserService, UserStats as CloudUserStats } from '../services/cloudUserService';
import { getCategoryNumericId } from '../utils/categoryUtils';
import { PendingAction, Report, UserStats } from './types';

class SyncService {
  // Convertir CloudReport en Report pour compatibilité
  private convertCloudReportToReport(cloudReport: CloudReport): Report {
    return {
      id: cloudReport.id,
      type: cloudReport.category_id, // Mapping pour compatibilité
      category_id: cloudReport.category_id, // Nouveau champ
      description: cloudReport.description,
      latitude: cloudReport.latitude,
      longitude: cloudReport.longitude,
      address: '', // Pas disponible dans CloudReport
      userId: cloudReport.user_id,
      createdAt: cloudReport.created_at,
      updatedAt: cloudReport.updated_at,
      confirmations: cloudReport.confirmation_count || 0,
      status: cloudReport.status as 'active' | 'resolved' | 'false_alarm' | 'pending' | 'confirmed' | 'rejected',
      imageUrl: undefined,
      isLocal: false,
      is_confirmed_by_user: cloudReport.is_confirmed_by_user || false, // Ajouter l'information de confirmation
    };
  }

  // Convertir CloudUserStats en UserStats pour compatibilité
  private convertCloudUserStatsToUserStats(cloudStats: CloudUserStats): UserStats {
    return {
      totalReports: cloudStats.totalReports,
      totalConfirmations: cloudStats.totalConfirmations,
      recentReports: cloudStats.recentReports,
      rank: 1, // Valeur par défaut
      level: Math.floor(cloudStats.totalReports / 5) + 1,
      badges: [], // Valeurs par défaut
    };
  }

  async processAction(action: PendingAction): Promise<void> {
    switch (action.type) {
      case 'CREATE_REPORT':
        await this.createReport(action.data);
        break;
      case 'UPDATE_REPORT':
        await this.updateReport(action.data.id, action.data.updates);
        break;
      case 'DELETE_REPORT':
        await this.deleteReport(action.data.id, action.data.userId);
        break;
      case 'CONFIRM_REPORT':
        await this.confirmReport(action.data.reportId, action.data.userId);
        break;
      default:
        throw new Error(`Action type not supported: ${action.type}`);
    }
  }

  private async createReport(reportData: any): Promise<Report> {
    try {
      // Convertir la catégorie si c'est une chaîne vers un ID numérique pour la compatibilité
      let categoryId = reportData.type || 'traffic_jam';
      
      // Si c'est déjà un numéro, le garder tel quel, sinon convertir
      if (typeof categoryId === 'string' && isNaN(Number(categoryId))) {
        categoryId = getCategoryNumericId(categoryId);
      }

      const result = await CloudReportService.createReport({
        title: reportData.description || 'Signalement',
        description: reportData.description,
        category_id: categoryId.toString(), // S'assurer que c'est une string pour le service
        latitude: reportData.latitude,
        longitude: reportData.longitude,
        severity: 'medium',
      }, reportData.userId);
      
      if (!result) {
        throw new Error('Failed to create report');
      }
      return this.convertCloudReportToReport(result);
    } catch (error) {
      Logger.error('Error creating report:', error);
      throw error;
    }
  }

  private async updateReport(id: string, updates: Partial<Report>): Promise<Report> {
    try {
      // CloudReportService n'a pas de méthode updateReport
      // On va simuler avec les données existantes
      throw new Error('Update report not implemented in CloudReportService');
    } catch (error) {
      Logger.error('Error updating report:', error);
      throw error;
    }
  }

  private async deleteReport(id: string, userId: string): Promise<void> {
    try {
      const success = await CloudReportService.deleteReport(id, userId);
      if (!success) {
        throw new Error('Failed to delete report');
      }
    } catch (error) {
      Logger.error('Error deleting report:', error);
      throw error;
    }
  }

  private async confirmReport(reportId: string, userId: string): Promise<void> {
    try {
      Logger.debug('☁️ Synchronisation confirmation vers le cloud...');
      
      const result = await CloudReportService.confirmReport(reportId, userId);
      
      if (!result.success) {
        if (result.alreadyConfirmed) {
          Logger.debug('ℹ️ L\'utilisateur avait déjà confirmé ce signalement');
          // Pas d'erreur - c'est un état valide
          return;
        } else {
          throw new Error(result.error || 'Échec de la confirmation');
        }
      }
      
      Logger.debug('✅ Confirmation synchronisée avec succès vers le cloud');
      
    } catch (error) {
      Logger.error('❌ Erreur synchronisation confirmation:', error);
      throw error;
    }
  }

  async fetchReports(userId?: string): Promise<Report[]> {
    try {
      Logger.debug(`🔄 Récupération des signalements pour l'utilisateur: ${userId}`);
      const cloudReports = await CloudReportService.getReports(undefined, userId);
      const reports = cloudReports.map(report => this.convertCloudReportToReport(report));
      Logger.debug(`✅ ${reports.length} signalements récupérés pour l'utilisateur`);
      return reports;
    } catch (error) {
      Logger.error('Error fetching reports:', error);
      throw error;
    }
  }

  async fetchAllReports(userId?: string): Promise<Report[]> {
    try {
      Logger.sync('🔄 Récupération de TOUS les signalements...');
      const cloudReports = await CloudReportService.getAllReports(undefined, userId);
      const reports = cloudReports.map(report => this.convertCloudReportToReport(report));
      Logger.debug(`✅ ${reports.length} signalements globaux récupérés`);
      return reports;
    } catch (error) {
      Logger.error('Error fetching all reports:', error);
      throw error;
    }
  }

  async fetchUserStats(userId?: string): Promise<UserStats | null> {
    try {
      if (!userId) {
        Logger.warn('No userId provided for getUserStats');
        return null;
      }
      const cloudStats = await CloudUserService.getUserStats(userId);
      if (!cloudStats) {
        return null;
      }
      return this.convertCloudUserStatsToUserStats(cloudStats);
    } catch (error) {
      Logger.error('Error fetching user stats:', error);
      throw error;
    }
  }

  async checkConnectivity(): Promise<boolean> {
    try {
      // Test simple de connectivité
      const response = await fetch('https://httpbin.org/status/200', {
        method: 'HEAD',
        timeout: 5000,
      } as any);
      return response.ok;
    } catch (error) {
      return false;
    }
  }
}

export const syncService = new SyncService();
