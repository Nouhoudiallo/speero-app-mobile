import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/appStore';
import Logger from '../utils/logger';

/**
 * Hook pour charger les données avec gestion intelligente du cache
 * Evite les écrans de chargement si des données sont déjà disponibles en cache
 */
export const useSmartDataLoading = () => {
  const initializationRef = useRef(false);
  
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
      // Éviter les initialisations multiples
      if (initializationRef.current) return;
      
      // Si le store n'est pas encore initialisé depuis la persistance, attendre
      if (!isInitialized) {
        initializeFromCache();
        return;
      }

      initializationRef.current = true;
      
      try {
        // Charger TOUS les signalements si pas en cache ou cache expiré
        if (reports.length === 0 || !isCacheValid('reports')) {
          Logger.sync('🔄 Chargement initial de tous les signalements');
          await fetchAllReports(true);
        }

        // Charger les stats utilisateur si nécessaire
        if (currentUser?.id && (!currentUser.stats || !isCacheValid('userStats'))) {
          Logger.sync('🔄 Chargement initial des statistiques');
          await fetchUserStats();
        }
      } catch (error) {
        Logger.error('❌ Erreur lors de l\'initialisation des données:', error);
        initializationRef.current = false; // Permettre un nouvel essai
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
  const fetchRef = useRef(false);
  
  const {
    currentUser,
    isCacheValid,
    fetchUserStats,
    isInitialized,
  } = useAppStore();

  useEffect(() => {
    if (!fetchRef.current && isInitialized && currentUser?.id && !isCacheValid('userStats')) {
      fetchRef.current = true;
      Logger.sync('🔄 Refresh automatique des statistiques utilisateur');
      fetchUserStats(false) // Pas de force refresh, utilise la logique de cache
        .finally(() => {
          fetchRef.current = false;
        });
    }
  }, [currentUser?.id, isInitialized, isCacheValid]);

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
  const fetchRef = useRef(false);
  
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
    if (fetchRef.current) return; // Éviter les appels multiples
    fetchRef.current = true;
    try {
      await fetchAllReports(true); // Force refresh de tous les signalements
    } finally {
      fetchRef.current = false;
    }
  };

  useEffect(() => {
    if (!fetchRef.current && isInitialized && !isCacheValid('reports')) {
      Logger.sync('🔄 Refresh automatique des signalements (tous)');
      refreshReports();
    }
  }, [isInitialized, isCacheValid]);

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
