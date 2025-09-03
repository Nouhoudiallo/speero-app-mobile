import { useUser } from '@clerk/clerk-expo';
import { useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { SYNC_CONFIG } from '../config/syncConfig';
import { SupabaseService } from '../services/supabaseService';
import { triggerSyncEvent } from './useSyncListener';

export interface AutoSyncStatus {
  isInitialSyncComplete: boolean;
  isSyncing: boolean;
  lastAutoSyncAt: string | null;
  error: string | null;
  syncCount: number;
}

export const useAutoSync = () => {
  const { user, isSignedIn } = useUser();
  const [autoSyncStatus, setAutoSyncStatus] = useState<AutoSyncStatus>({
    isInitialSyncComplete: false,
    isSyncing: false,
    lastAutoSyncAt: null,
    error: null,
    syncCount: 0
  });

  // Fonction principale de synchronisation automatique
  const performAutoSync = async (reason: string = 'manual') => {
    if (!user?.id || !isSignedIn) {
      console.log('❌ Auto-sync skipped: User not signed in');
      return false;
    }

    if (autoSyncStatus.isSyncing) {
      console.log('⏳ Auto-sync already in progress, skipping');
      return false;
    }

    console.log(`🔄 Starting auto-sync (${reason})...`);
    
    setAutoSyncStatus(prev => ({
      ...prev,
      isSyncing: true,
      error: null
    }));

    try {
      // Vérifier la connectivité internet d'abord
      const isOnline = await SupabaseService.checkConnection();
      if (!isOnline) {
        throw new Error('Pas de connexion internet disponible');
      }

      // Effectuer la synchronisation complète bidirectionnelle
      const syncSuccess = await SupabaseService.fullSync(user.id);
      
      if (syncSuccess) {
        const now = new Date().toISOString();
        setAutoSyncStatus(prev => ({
          ...prev,
          isSyncing: false,
          isInitialSyncComplete: true,
          lastAutoSyncAt: now,
          error: null,
          syncCount: prev.syncCount + 1
        }));
        
        // Déclencher un événement pour notifier les autres composants
        triggerSyncEvent();
        
        console.log(`✅ Auto-sync completed successfully (${reason})`);
        return true;
      } else {
        throw new Error('Échec de la synchronisation avec le serveur');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur de synchronisation inconnue';
      console.error('❌ Auto-sync failed:', errorMessage);
      
      setAutoSyncStatus(prev => ({
        ...prev,
        isSyncing: false,
        error: errorMessage
      }));
      
      return false;
    }
  };

  // Synchronisation au démarrage de l'app (après connexion utilisateur)
  useEffect(() => {
    if (isSignedIn && user?.id && !autoSyncStatus.isInitialSyncComplete && !autoSyncStatus.isSyncing) {
      // Délai configuré pour laisser le temps à l'interface de se charger
      const timer = setTimeout(() => {
        performAutoSync('app_startup');
      }, SYNC_CONFIG.INITIAL_SYNC_DELAY);

      return () => clearTimeout(timer);
    }
  }, [isSignedIn, user?.id, autoSyncStatus.isInitialSyncComplete, autoSyncStatus.isSyncing]);

  // Synchronisation quand l'app revient en premier plan
  useEffect(() => {
    let appStateSubscription: any = null;

    if (isSignedIn && user?.id) {
      const handleAppStateChange = (nextAppState: AppStateStatus) => {
        // Synchroniser quand l'app devient active (retour du background)
        if (nextAppState === 'active' && autoSyncStatus.isInitialSyncComplete) {
          // Vérifier si cela fait plus du délai minimum depuis la dernière sync
          const minSyncAgo = new Date(Date.now() - SYNC_CONFIG.MIN_SYNC_INTERVAL).toISOString();
          
          if (!autoSyncStatus.lastAutoSyncAt || autoSyncStatus.lastAutoSyncAt < minSyncAgo) {
            setTimeout(() => {
              performAutoSync('app_foreground');
            }, SYNC_CONFIG.FOREGROUND_SYNC_DELAY);
          }
        }
      };

      appStateSubscription = AppState.addEventListener('change', handleAppStateChange);
    }

    return () => {
      if (appStateSubscription) {
        appStateSubscription.remove();
      }
    };
  }, [isSignedIn, user?.id, autoSyncStatus.isInitialSyncComplete, autoSyncStatus.lastAutoSyncAt]);

  // Synchronisation périodique (toutes les 5 minutes si l'app est active)
  useEffect(() => {
    let intervalId: any = null;

    if (isSignedIn && user?.id && autoSyncStatus.isInitialSyncComplete) {
      intervalId = setInterval(() => {
        // Synchroniser seulement si l'app est active
        if (AppState.currentState === 'active') {
          performAutoSync('periodic_sync');
        }
      }, SYNC_CONFIG.PERIODIC_SYNC_INTERVAL);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isSignedIn, user?.id, autoSyncStatus.isInitialSyncComplete]);

  // Fonction pour forcer une synchronisation manuelle
  const forceSync = async (): Promise<boolean> => {
    return await performAutoSync('manual_force');
  };

  // Fonction pour réinitialiser le statut d'erreur
  const clearError = () => {
    setAutoSyncStatus(prev => ({
      ...prev,
      error: null
    }));
  };

  // Obtenir le statut de synchronisation sous forme lisible
  const getSyncStatusText = (): string => {
    if (autoSyncStatus.isSyncing) {
      return SYNC_CONFIG.STATUS_MESSAGES.SYNCING;
    }
    
    if (autoSyncStatus.error) {
      return `${SYNC_CONFIG.STATUS_MESSAGES.ERROR}: ${autoSyncStatus.error}`;
    }
    
    if (!autoSyncStatus.isInitialSyncComplete) {
      return SYNC_CONFIG.STATUS_MESSAGES.PENDING;
    }
    
    if (autoSyncStatus.lastAutoSyncAt) {
      const lastSync = new Date(autoSyncStatus.lastAutoSyncAt);
      const now = new Date();
      const diffMinutes = Math.floor((now.getTime() - lastSync.getTime()) / (1000 * 60));
      
      if (diffMinutes < 1) return '✅ Synchronisé maintenant';
      if (diffMinutes < 60) return `✅ Synchronisé il y a ${diffMinutes}min`;
      if (diffMinutes < 24 * 60) return `✅ Synchronisé il y a ${Math.floor(diffMinutes / 60)}h`;
      return '⚠️ Dernière sync ancienne';
    }
    
    return '⚪ Pas encore synchronisé';
  };

  // Obtenir le statut complet pour les composants
  const getSyncDetails = () => {
    return {
      ...autoSyncStatus,
      statusText: getSyncStatusText(),
      isReady: autoSyncStatus.isInitialSyncComplete,
      canSync: isSignedIn && !!user?.id && !autoSyncStatus.isSyncing
    };
  };

  return {
    autoSyncStatus,
    performAutoSync,
    forceSync,
    clearError,
    getSyncStatusText,
    getSyncDetails,
    isReady: autoSyncStatus.isInitialSyncComplete,
    isSyncing: autoSyncStatus.isSyncing,
    error: autoSyncStatus.error
  };
};
