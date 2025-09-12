import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { useEffect } from 'react';
import { useAppStore } from '../store/appStore';

export const useNetworkSync = () => {
  const { setOnlineStatus, processPendingActions } = useAppStore();

  useEffect(() => {
    // Écouter les changements de connectivité
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const isOnline = state.isConnected && state.isInternetReachable;
      setOnlineStatus(isOnline ?? false);
    });

    // Sync périodique en arrière-plan (seulement pour les actions en attente)
    const syncInterval = setInterval(() => {
      processPendingActions();
    }, 30000); // Toutes les 30 secondes

    return () => {
      unsubscribe();
      clearInterval(syncInterval);
    };
  }, [setOnlineStatus, processPendingActions]);
};
