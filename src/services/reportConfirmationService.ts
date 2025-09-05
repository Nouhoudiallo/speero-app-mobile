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
   * Cette méthode est maintenant principalement utilisée par le sync service
   * Le store gère la logique optimiste et la propagation
   */
  static async confirmReport(reportId: string, userId: string): Promise<boolean> {
    try {
      console.log(`☁️ Service: Confirmation signalement cloud: ${reportId} par ${userId}`);
      
      // Appeler directement le service cloud sans vérification de cache
      // Car la vérification est déjà faite dans CloudReportService
      const result = await CloudReportService.confirmReport(reportId, userId);
      const success = result.success;
      
      if (success) {
        // Mettre à jour le cache local pour maintenir la cohérence
        const cacheKey = `${reportId}-${userId}`;
        this.confirmationCache.set(cacheKey, true);
        
        // Incrémenter le compteur dans le cache
        const currentCount = this.countCache.get(reportId) || 0;
        this.countCache.set(reportId, currentCount + 1);
        
        console.log(`✅ Service: Confirmation cloud réussie: ${reportId}`);
      } else {
        console.log(`❌ Service: Échec confirmation cloud: ${reportId} (peut-être déjà confirmé)`);
      }
      
      return success;
    } catch (error) {
      console.error('❌ Service: Erreur confirmation signalement:', error);
      return false;
    }
  }

  /**
   * Confirmer un signalement avec gestion complète du processus
   * Cette méthode gère : store -> propagation -> cloud
   * Utilisée si on veut bypasser le store (non recommandé)
   */
  static async confirmReportComplete(reportId: string, userId: string, onStoreUpdate?: (success: boolean) => void): Promise<boolean> {
    try {
      console.log(`🔄 Processus complet de confirmation: ${reportId}`);
      
      // Étape 1: Mettre à jour le cache local immédiatement (optimiste)
      this.confirmationCache.set(`${reportId}-${userId}`, true);
      const currentCount = this.countCache.get(reportId) || 0;
      this.countCache.set(reportId, currentCount + 1);
      
      // Notifier le store de la mise à jour si callback fourni
      if (onStoreUpdate) {
        onStoreUpdate(true);
      }
      
      // Étape 2: Synchroniser avec le cloud
      const cloudSuccess = await this.confirmReport(reportId, userId);
      
      if (!cloudSuccess) {
        // Rollback si échec cloud
        this.confirmationCache.set(`${reportId}-${userId}`, false);
        this.countCache.set(reportId, Math.max(0, currentCount));
        
        if (onStoreUpdate) {
          onStoreUpdate(false);
        }
      }
      
      return cloudSuccess;
    } catch (error) {
      console.error('❌ Erreur processus complet confirmation:', error);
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
   * Marquer immédiatement qu'un utilisateur a confirmé (pour empêcher les doubles clics)
   * Cette méthode est appelée AVANT l'appel cloud pour empêcher les races conditions
   */
  static markAsConfirmed(reportId: string, userId: string): void {
    const cacheKey = `${reportId}-${userId}`;
    this.confirmationCache.set(cacheKey, true);
    console.log(`🔒 Marquage immédiat: ${userId} a confirmé ${reportId}`);
  }

  /**
   * Annuler le marquage de confirmation (en cas d'échec)
   */
  static unmarkAsConfirmed(reportId: string, userId: string): void {
    const cacheKey = `${reportId}-${userId}`;
    this.confirmationCache.set(cacheKey, false);
    console.log(`🔓 Annulation marquage: ${userId} pour ${reportId}`);
  }

  /**
   * Mettre à jour le cache avec les données du cloud
   * Appelé lors du chargement des signalements
   */
  static updateCache(reportId: string, userId: string, hasConfirmed: boolean, confirmationCount: number): void {
    const cacheKey = `${reportId}-${userId}`;
    
    // Ne pas écraser si on a des données locales plus récentes (optimiste)
    const existingConfirmed = this.confirmationCache.get(cacheKey);
    const existingCount = this.countCache.get(reportId) || 0;
    
    // Mettre à jour seulement si les nouvelles données sont supérieures ou égales
    if (hasConfirmed || !existingConfirmed) {
      this.confirmationCache.set(cacheKey, hasConfirmed);
    }
    
    if (confirmationCount >= existingCount) {
      this.countCache.set(reportId, confirmationCount);
    }
    
    console.log(`🔄 Cache updated: ${reportId} -> confirmé=${hasConfirmed}, count=${confirmationCount}`);
  }

  /**
   * Forcer la mise à jour du cache avec les données cloud (écrase les données locales)
   * Utilisé après un refresh depuis le serveur pour s'assurer que les données cloud prennent priorité
   */
  static forceUpdateFromCloud(reportId: string, userId: string, hasConfirmed: boolean, confirmationCount: number): void {
    const cacheKey = `${reportId}-${userId}`;
    this.confirmationCache.set(cacheKey, hasConfirmed);
    this.countCache.set(reportId, confirmationCount);
    console.log(`☁️ Cache forcé depuis cloud: ${reportId} -> confirmé=${hasConfirmed}, count=${confirmationCount}`);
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

  /**
   * Synchroniser les données d'un signalement spécifique depuis le cloud
   * Utile après une confirmation pour récupérer les données à jour
   */
  static async syncReportFromCloud(reportId: string, userId?: string): Promise<{count: number, isConfirmed: boolean}> {
    try {
      const confirmations = await this.getReportConfirmations(reportId);
      const count = confirmations.length;
      const isConfirmed = userId ? confirmations.some(c => c.user_id === userId) : false;
      
      if (userId) {
        this.updateCache(reportId, userId, isConfirmed, count);
      } else {
        this.countCache.set(reportId, count);
      }
      
      console.log(`🔄 Sync cloud réussie: ${reportId} -> count=${count}, confirmed=${isConfirmed}`);
      return { count, isConfirmed };
    } catch (error) {
      console.error('❌ Erreur sync cloud:', error);
      return { count: this.getConfirmationCount(reportId), isConfirmed: userId ? this.hasUserConfirmed(reportId, userId) : false };
    }
  }
}
