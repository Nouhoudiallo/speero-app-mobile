import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';

// Système d'événements simple pour React Native
class SyncEventEmitter {
  private listeners: Set<() => void> = new Set();

  addListener(callback: () => void) {
    this.listeners.add(callback);
  }

  removeListener(callback: () => void) {
    this.listeners.delete(callback);
  }

  emit() {
    this.listeners.forEach(callback => {
      try {
        callback();
      } catch (error) {
        console.error('Error in sync listener:', error);
      }
    });
  }
}

const syncEventEmitter = new SyncEventEmitter();

// Hook pour écouter les événements de synchronisation
export const useSyncListener = (onSyncComplete: () => void) => {
  const callbackRef = useRef(onSyncComplete);
  callbackRef.current = onSyncComplete;

  useEffect(() => {
    const handleSyncComplete = () => {
      if (callbackRef.current) {
        callbackRef.current();
      }
    };

    // Ajouter le listener
    syncEventEmitter.addListener(handleSyncComplete);

    // Écouter les changements d'état de l'app (retour en premier plan)
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // Délai court pour permettre aux autres composants de finir leur sync
        setTimeout(handleSyncComplete, 1000);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      syncEventEmitter.removeListener(handleSyncComplete);
      if (subscription) {
        subscription.remove();
      }
    };
  }, []);
};

// Fonction utilitaire pour déclencher un événement de synchronisation
export const triggerSyncEvent = () => {
  console.log('📢 Triggering sync event...');
  syncEventEmitter.emit();
};
