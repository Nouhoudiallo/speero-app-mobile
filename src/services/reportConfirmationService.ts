/**
 * Service de confirmation des signalements utilisant le cloud Supabase
 * Remplace toute logique locale par des appels cloud directs
 */
import { CloudReportService } from './cloudReportService';

export class ReportConfirmationService {
  // Cache local temporaire pour éviter les appels répétés
  private static confirmationCache = new Map<string, boolean>();
  private static countCache = new Map<string, number>();

  /**
   * Confirmer un signalement via le cloud
   */
  static async confirmReport(reportId: string, userId: string): Promise<boolean> {
    try {
      console.log(`☁️ Confirmation signalement cloud: ${reportId} par ${userId}`);
      
      const success = await CloudReportService.confirmReport(reportId, userId);
      
      if (success) {
        // Mettre à jour le cache local
        this.confirmationCache.set(`${reportId}-${userId}`, true);
        
        // Incrémenter le compteur dans le cache
        const currentCount = this.countCache.get(reportId) || 0;
        this.countCache.set(reportId, currentCount + 1);
        
        console.log(`✅ Signalement confirmé avec succès: ${reportId}`);
      }
      
      return success;
    } catch (error) {
      console.error('❌ Erreur confirmation signalement:', error);
      return false;
    }
  }

  /**
   * Vérifier si un utilisateur a déjà confirmé un signalement
   * Utilise le cache local en premier, puis vérifie le cloud si nécessaire
   */
  static hasUserConfirmed(reportId: string, userId: string): boolean {
    const cacheKey = `${reportId}-${userId}`;
    
    // Vérifier le cache local d'abord
    if (this.confirmationCache.has(cacheKey)) {
      return this.confirmationCache.get(cacheKey) || false;
    }
    
    // Si pas dans le cache, on considère que non (sera vérifié lors du chargement des signalements)
    return false;
  }

  /**
   * Obtenir le nombre de confirmations pour un signalement
   * Utilise le cache local en premier
   */
  static getConfirmationCount(reportId: string): number {
    return this.countCache.get(reportId) || 0;
  }

  /**
   * Mettre à jour le cache avec les données du cloud
   * Appelé lors du chargement des signalements
   */
  static updateCache(reportId: string, userId: string, hasConfirmed: boolean, confirmationCount: number): void {
    const cacheKey = `${reportId}-${userId}`;
    this.confirmationCache.set(cacheKey, hasConfirmed);
    this.countCache.set(reportId, confirmationCount);
  }

  /**
   * Vider le cache (utile lors de la déconnexion ou refresh)
   */
  static clearCache(): void {
    this.confirmationCache.clear();
    this.countCache.clear();
    console.log('🧹 Cache confirmations vidé');
  }

  /**
   * Récupérer les confirmations d'un signalement depuis le cloud
   */
  static async getReportConfirmations(reportId: string) {
    try {
      return await CloudReportService.getReportConfirmations(reportId);
    } catch (error) {
      console.error('❌ Erreur récupération confirmations:', error);
      return [];
    }
  }
}
