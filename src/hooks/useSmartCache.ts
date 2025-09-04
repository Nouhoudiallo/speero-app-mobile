import { useEffect } from 'react';
import { useAppStore } from '../store/appStore';

/**
 * Hook pour charger les données avec gestion intelligente du cache
 * Evite les écrans de chargement si des données sont déjà disponibles en cache
 */
export const useSmartDataLoading = () => {
  const {
    isLoading,
    isRefreshing,
    isInitialized,
    reports,
    currentUser,
    isCacheValid,
    fetchReports,
    fetchAllReports,
    fetchUserStats,
    initializeFromCache,
  } = useAppStore();

  useEffect(() => {
    const initializeData = async () => {
      // Si le store n'est pas encore initialisé depuis la persistance, attendre
      if (!isInitialized) {
        initializeFromCache();
        return;
      }

      // Charger TOUS les signalements si pas en cache ou cache expiré
      if (reports.length === 0 || !isCacheValid('reports')) {
        console.log('🔄 Chargement initial de tous les signalements');
        await fetchAllReports(true);
      }

      // Charger les stats utilisateur si nécessaire
      if (currentUser?.id && (!currentUser.stats || !isCacheValid('userStats'))) {
        console.log('🔄 Chargement initial des statistiques');
        await fetchUserStats();
      }
    };

    initializeData();
  }, [isInitialized, currentUser?.id]);

  return {
    // Loading est true seulement si on n'a pas de données en cache
    isLoading: isLoading && reports.length === 0,
    isRefreshing,
    hasData: reports.length > 0,
    hasUserStats: !!currentUser?.stats,
    isCacheValid,
  };
};

/**
 * Hook pour les statistiques utilisateur avec cache intelligent
 */
export const useUserStatsWithCache = () => {
  const {
    currentUser,
    isCacheValid,
    fetchUserStats,
    isInitialized,
  } = useAppStore();

  useEffect(() => {
    if (isInitialized && currentUser?.id && !isCacheValid('userStats')) {
      console.log('🔄 Refresh automatique des statistiques utilisateur');
      fetchUserStats(false); // Pas de force refresh, utilise la logique de cache
    }
  }, [currentUser?.id, isInitialized]);

  return {
    stats: currentUser?.stats,
    isStatsLoading: !currentUser?.stats && isInitialized,
    isStatsValid: currentUser?.stats && isCacheValid('userStats'),
  };
};

/**
 * Hook pour les signalements avec cache intelligent
 */
export const useReportsWithCache = () => {
  const {
    reports,
    isLoading,
    isRefreshing,
    isCacheValid,
    fetchReports,
    fetchAllReports,
    isInitialized,
  } = useAppStore();

  const refreshReports = async () => {
    await fetchAllReports(true); // Force refresh de tous les signalements
  };

  useEffect(() => {
    if (isInitialized && !isCacheValid('reports')) {
      console.log('🔄 Refresh automatique des signalements (tous)');
      refreshReports(); // Utiliser la nouvelle fonction pour récupérer tous les signalements
    }
  }, [isInitialized]);

  return {
    reports,
    isLoading: isLoading && reports.length === 0, // Loading seulement si pas de cache
    isRefreshing,
    hasData: reports.length > 0,
    isCacheValid: isCacheValid('reports'),
    refresh: refreshReports,
  };
};

/**
 * Hook pour vérifier l'état global du cache
 */
export const useCacheStatus = () => {
  const {
    cacheTimestamps,
    cacheValidityPeriod,
    isCacheValid,
    invalidateCache,
    isInitialized,
  } = useAppStore();

  const getCacheAge = (cacheType: keyof typeof cacheTimestamps) => {
    const now = Date.now();
    const cacheTime = cacheTimestamps[cacheType];
    return cacheTime > 0 ? now - cacheTime : null;
  };

  const getCacheStatus = (cacheType: keyof typeof cacheTimestamps) => {
    const age = getCacheAge(cacheType);
    if (!age) return 'empty';
    if (age < cacheValidityPeriod) return 'valid';
    return 'expired';
  };

  return {
    isInitialized,
    cacheStatus: {
      reports: getCacheStatus('reports'),
      userStats: getCacheStatus('userStats'),
      users: getCacheStatus('users'),
    },
    cacheAges: {
      reports: getCacheAge('reports'),
      userStats: getCacheAge('userStats'),
      users: getCacheAge('users'),
    },
    isCacheValid,
    invalidateCache,
    cacheValidityPeriod,
  };
};
