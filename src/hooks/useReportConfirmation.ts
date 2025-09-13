import { useCallback, useState } from 'react';
import { useAppStore } from '../store/appStore';
import Logger from '../utils/logger';

export interface ConfirmationState {
  isConfirming: boolean;
  isConfirmed: boolean;
  confirmationCount: number;
  error: string | null;
}

/**
 * Hook pour gérer les confirmations de signalements
 * Implémente le processus : Store -> Propagation -> Cloud
 */
export const useReportConfirmation = (reportId: string) => {
  const store = useAppStore();
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Récupérer les données du signalement depuis le store
  const report = store.reports.find(r => r.id === reportId);
  const currentUser = store.currentUser;

  /**
   * Confirmer le signalement
   * Suit le processus : Store local -> Propagation -> Cloud
   */
  const confirmReport = useCallback(async () => {
    if (!currentUser?.id || !report) {
      setError('Utilisateur non connecté ou signalement introuvable');
      return false;
    }

    if (isConfirming) {
      Logger.warn('⚠️ Confirmation déjà en cours');
      return false;
    }

    setIsConfirming(true);
    setError(null);

    try {
      Logger.debug('🎯 Hook: Démarrage processus de confirmation');
      
      // Utiliser la méthode du store qui implémente le processus complet
      await store.confirmReport(reportId);
      
      Logger.debug('✅ Hook: Processus de confirmation terminé avec succès');
      return true;
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      Logger.error('❌ Hook: Erreur lors de la confirmation:', errorMessage);
      setError(errorMessage);
      return false;
    } finally {
      setIsConfirming(false);
    }
  }, [reportId, currentUser?.id, report, isConfirming, store]);

  /**
   * Vérifier si l'utilisateur a déjà confirmé ce signalement
   */
  const hasUserConfirmed = useCallback(() => {
    // Cette logique pourrait être améliorée en gardant une trace 
    // des confirmations par utilisateur dans le store
    // Pour l'instant, on se base sur l'état local du cache
    return false; // À implémenter selon vos besoins
  }, [reportId, currentUser?.id]);

  /**
   * Obtenir les statistiques de confirmation
   */
  const getConfirmationStats = useCallback(() => {
    return {
      isConfirming,
      isConfirmed: hasUserConfirmed(),
      confirmationCount: report?.confirmations || 0,
      error,
      canConfirm: !!currentUser?.id && !!report && !isConfirming && !hasUserConfirmed(),
    };
  }, [isConfirming, hasUserConfirmed, report?.confirmations, error, currentUser?.id, report]);

  return {
    // Actions
    confirmReport,
    
    // État
    ...getConfirmationStats(),
    
    // Métadonnées
    reportId,
    userId: currentUser?.id,
    report,
  };
};

/**
 * Hook simplifié pour les confirmations rapides
 */
export const useQuickConfirmation = () => {
  const store = useAppStore();
  
  const quickConfirm = useCallback(async (reportId: string) => {
    try {
      await store.confirmReport(reportId);
      return true;
    } catch (error) {
      Logger.error('Erreur confirmation rapide:', error);
      return false;
    }
  }, [store]);

  return { quickConfirm };
};

/**
 * Hook pour surveiller l'état de synchronisation des confirmations
 */
export const useConfirmationSyncStatus = () => {
  const store = useAppStore();
  
  // Calculer le nombre de confirmations en attente de synchronisation
  const pendingConfirmations = store.pendingActions.filter(
    action => action.type === 'CONFIRM_REPORT'
  ).length;

  const isFullySynced = pendingConfirmations === 0;
  const isOnline = store.isOnline;
  
  return {
    pendingConfirmations,
    isFullySynced,
    isOnline,
    canSync: isOnline && pendingConfirmations > 0,
    
    // Actions
    forceSyncConfirmations: store.processPendingActions,
    forceFullSync: store.forceSync,
  };
};
