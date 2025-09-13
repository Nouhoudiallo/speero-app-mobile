import { AppState } from './types';

/**
 * Sélecteurs memoizés pour éviter les re-renders inutiles
 */

// Sélecteur pour les données utilisateur
export const selectUserData = (state: AppState) => ({
  users: state.users,
  currentUser: state.currentUser,
});

// Sélecteur pour les statistiques utilisateur
export const selectUserStats = (state: AppState) => state.currentUser?.stats;

// Sélecteur pour les signalements
export const selectReports = (state: AppState) => ({
  reports: state.reports,
  isLoading: state.isLoading,
  isRefreshing: state.isRefreshing,
});

// Sélecteur pour l'état de chargement
export const selectLoadingState = (state: AppState) => ({
  isLoading: state.isLoading,
  isRefreshing: state.isRefreshing,
  isInitialized: state.isInitialized,
});

// Sélecteur pour l'état du cache
export const selectCacheState = (state: AppState) => ({
  cacheTimestamps: state.cacheTimestamps,
  cacheValidityPeriod: state.cacheValidityPeriod,
});

// Sélecteur pour les notifications
export const selectNotifications = (state: AppState) => state.notifications;

// Sélecteur pour les filtres
export const selectFilters = (state: AppState) => state.filters;

// Sélecteur pour l'état de connexion
export const selectConnectionState = (state: AppState) => ({
  isOnline: state.isOnline,
  lastSyncTime: state.lastSyncTime,
  pendingActions: state.pendingActions,
});
