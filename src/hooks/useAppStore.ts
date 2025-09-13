import { useAppStore } from '../store/appStore';
import { useAppInitialization } from './useAppInitialization';
import { useNetworkSync } from './useNetworkSync';
import { useSmartDataLoading, useUserStatsWithCache } from './useSmartCache';

export const useReports = () => {
  const {
    reports,
    isRefreshing,
    selectedReport,
    addReport,
    updateReport,
    deleteReport,
    confirmReport,
    setSelectedReport,
    fetchReports,
    refreshData,
  } = useAppStore();

  // Utilise le chargement intelligent avec cache
  const { isLoading } = useSmartDataLoading();
  
  // Initialiser la sync réseau
  useNetworkSync();

  return {
    reports,
    isLoading, // Basé sur le cache intelligent
    isRefreshing,
    selectedReport,
    actions: {
      addReport,
      updateReport,
      deleteReport,
      confirmReport,
      setSelectedReport,
      refresh: refreshData,
      fetch: fetchReports,
    },
  };
};

export const useUserProfile = () => {
  const {
    currentUser,
    updateUserStats,
    setCurrentUser,
    fetchUserStats,
  } = useAppStore();

  // Utilise les stats avec cache intelligent
  const { stats, isStatsLoading } = useUserStatsWithCache();

  return {
    user: currentUser,
    stats: stats || currentUser?.stats,
    isLoading: isStatsLoading,
    actions: {
      updateStats: updateUserStats,
      setUser: setCurrentUser,
      fetchStats: fetchUserStats,
    },
  };
};

export const useNotifications = () => {
  const {
    notifications,
    addNotification,
    removeNotification,
    clearNotifications,
  } = useAppStore();

  return {
    notifications,
    actions: {
      add: addNotification,
      remove: removeNotification,
      clear: clearNotifications,
    },
  };
};

export const useSync = () => {
  const {
    pendingActions,
    isOnline,
    lastSyncTime,
    processPendingActions,
    forceSync,
  } = useAppStore();

  return {
    pendingActions,
    isOnline,
    lastSyncTime,
    hasPendingActions: pendingActions.length > 0,
    actions: {
      sync: processPendingActions,
      forceSync,
    },
  };
};

// Hook principal pour initialiser l'app
export const useApp = () => {
  useAppInitialization();
  useNetworkSync();
  
  const { isLoading, isOnline, pendingActions } = useAppStore();
  
  return {
    isLoading,
    isOnline,
    hasPendingSync: pendingActions.length > 0,
  };
};
