import { useUser } from '@clerk/clerk-expo';
import { useEffect, useState } from 'react';
import { SupabaseService } from '../services/supabaseService';

export interface CloudSyncStatus {
  isOffline: boolean;
  lastSyncAt: string | null;
  isPending: boolean;
  error: string | null;
  pendingChanges: number;
  totalReports: number;
  syncedReports: number;
}

export const useCloudSync = () => {
  const { user } = useUser();
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>({
    isOffline: !navigator.onLine,
    lastSyncAt: null,
    isPending: false,
    error: null,
    pendingChanges: 0,
    totalReports: 0,
    syncedReports: 0
  });

  // Écouter les changements de connectivité
  useEffect(() => {
    const handleOnline = () => {
      setSyncStatus(prev => ({ ...prev, isOffline: false, error: null }));
      // Déclencher une synchronisation automatique lors du retour en ligne
      if (user?.id) {
        triggerSync();
      }
    };

    const handleOffline = () => {
      setSyncStatus(prev => ({ ...prev, isOffline: true }));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [user?.id]);

  // Charger les statistiques de synchronisation
  const loadSyncStats = async () => {
    if (!user?.id) return;

    try {
      const stats = await SupabaseService.getSyncStats(user.id);
      setSyncStatus(prev => ({
        ...prev,
        totalReports: stats.totalReports,
        syncedReports: stats.syncedReports,
        lastSyncAt: stats.lastSyncAt,
        isOffline: !stats.isOnline,
        pendingChanges: Math.max(0, stats.totalReports - stats.syncedReports)
      }));
    } catch (error) {
      console.error('Error loading sync stats:', error);
    }
  };

  // Synchronisation automatique périodique
  useEffect(() => {
    if (!user?.id) return;

    // Charger les stats au démarrage
    loadSyncStats();

    const interval = setInterval(() => {
      loadSyncStats();
      
      // Auto-sync toutes les 5 minutes si en ligne
      if (!syncStatus.isOffline && syncStatus.pendingChanges > 0) {
        triggerSync();
      }
    }, 5 * 60 * 1000); // Toutes les 5 minutes

    return () => clearInterval(interval);
  }, [user?.id]);

  // Déclencher une synchronisation manuelle
  const triggerSync = async (): Promise<boolean> => {
    if (!user?.id) {
      setSyncStatus(prev => ({ ...prev, error: 'Utilisateur non connecté' }));
      return false;
    }

    if (syncStatus.isOffline) {
      setSyncStatus(prev => ({ ...prev, error: 'Mode hors ligne' }));
      return false;
    }

    setSyncStatus(prev => ({ ...prev, isPending: true, error: null }));

    try {
      const success = await SupabaseService.fullSync(user.id);
      
      if (success) {
        await loadSyncStats(); // Recharger les stats après sync
        setSyncStatus(prev => ({
          ...prev,
          isPending: false,
          lastSyncAt: new Date().toISOString(),
          error: null
        }));
      } else {
        setSyncStatus(prev => ({
          ...prev,
          isPending: false,
          error: 'Échec de la synchronisation'
        }));
      }

      return success;
    } catch (error) {
      setSyncStatus(prev => ({
        ...prev,
        isPending: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
      return false;
    }
  };

  // Synchroniser uniquement vers le cloud
  const syncToCloud = async (): Promise<boolean> => {
    if (!user?.id || syncStatus.isOffline) return false;

    setSyncStatus(prev => ({ ...prev, isPending: true, error: null }));

    try {
      const success = await SupabaseService.syncReportsToCloud(user.id) && 
                     await SupabaseService.syncUserToCloud(user.id);
      
      if (success) {
        await loadSyncStats();
      }
      
      setSyncStatus(prev => ({
        ...prev,
        isPending: false,
        lastSyncAt: success ? new Date().toISOString() : prev.lastSyncAt,
        error: success ? null : 'Échec de la synchronisation vers le cloud'
      }));

      return success;
    } catch (error) {
      setSyncStatus(prev => ({
        ...prev,
        isPending: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
      return false;
    }
  };

  // Synchroniser uniquement depuis le cloud
  const syncFromCloud = async (): Promise<boolean> => {
    if (!user?.id || syncStatus.isOffline) return false;

    setSyncStatus(prev => ({ ...prev, isPending: true, error: null }));

    try {
      const success = await SupabaseService.syncReportsFromCloud(user.id) && 
                     await SupabaseService.syncUserFromCloud(user.id);
      
      if (success) {
        await loadSyncStats();
      }
      
      setSyncStatus(prev => ({
        ...prev,
        isPending: false,
        lastSyncAt: success ? new Date().toISOString() : prev.lastSyncAt,
        error: success ? null : 'Échec de la synchronisation depuis le cloud'
      }));

      return success;
    } catch (error) {
      setSyncStatus(prev => ({
        ...prev,
        isPending: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      }));
      return false;
    }
  };

  // Marquer qu'il y a des changements en attente
  const markPendingChanges = (count: number = 1) => {
    setSyncStatus(prev => ({
      ...prev,
      pendingChanges: prev.pendingChanges + count
    }));
  };

  // Obtenir le statut de la synchronisation sous forme de texte
  const getSyncStatusText = (): string => {
    if (syncStatus.isPending) return '🔄 Synchronisation...';
    if (syncStatus.isOffline) return '📴 Hors ligne';
    if (syncStatus.error) return '❌ Erreur de synchronisation';
    if (syncStatus.pendingChanges > 0) return `📤 ${syncStatus.pendingChanges} modifications en attente`;
    if (syncStatus.lastSyncAt) {
      const lastSync = new Date(syncStatus.lastSyncAt);
      const now = new Date();
      const diffMinutes = Math.floor((now.getTime() - lastSync.getTime()) / (1000 * 60));
      
      if (diffMinutes < 1) return '✅ Synchronisé à l\'instant';
      if (diffMinutes < 60) return `✅ Synchronisé il y a ${diffMinutes}min`;
      if (diffMinutes < 24 * 60) return `✅ Synchronisé il y a ${Math.floor(diffMinutes / 60)}h`;
      return '⚠️ Synchronisation ancienne';
    }
    return '⚪ Non synchronisé';
  };

  // Obtenir la couleur du statut
  const getSyncStatusColor = (): string => {
    if (syncStatus.isPending) return '#3B82F6'; // Bleu
    if (syncStatus.isOffline || syncStatus.error) return '#EF4444'; // Rouge
    if (syncStatus.pendingChanges > 0) return '#F59E0B'; // Orange
    if (syncStatus.lastSyncAt) return '#10B981'; // Vert
    return '#6B7280'; // Gris
  };

  // Obtenir des informations détaillées sur la synchronisation
  const getSyncDetails = () => {
    return {
      status: getSyncStatusText(),
      color: getSyncStatusColor(),
      totalReports: syncStatus.totalReports,
      syncedReports: syncStatus.syncedReports,
      pendingChanges: syncStatus.pendingChanges,
      lastSyncAt: syncStatus.lastSyncAt,
      isOnline: !syncStatus.isOffline,
      isPending: syncStatus.isPending,
      error: syncStatus.error
    };
  };

  return {
    syncStatus,
    triggerSync,
    syncToCloud,
    syncFromCloud,
    markPendingChanges,
    getSyncStatusText,
    getSyncStatusColor,
    getSyncDetails,
    loadSyncStats,
    isOnline: !syncStatus.isOffline,
    canSync: !syncStatus.isOffline && !syncStatus.isPending && !!user?.id
  };
};
