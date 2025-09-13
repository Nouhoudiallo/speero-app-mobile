/**
 * Hook React pour les statistiques utilisateur persistantes
 * Synchronise automatiquement avec Supabase
 */
import { useUser } from '@clerk/clerk-expo';
import { useCallback, useEffect, useState } from 'react';
import { CloudUserStatsService, type UserStatsDisplay } from '../services/cloudUserStatsService';
import Logger from '../utils/logger';

export const useCloudUserStats = (autoRefresh: boolean = true) => {
  const { user } = useUser();
  const [stats, setStats] = useState<UserStatsDisplay | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Charger les statistiques depuis la base de données
   */
  const loadStats = useCallback(async (showLoader = true) => {
    if (!user?.id) {
      setStats(null);
      return;
    }

    if (showLoader) {
      setLoading(true);
    }
    setError(null);

    try {
      Logger.debug(`📊 Chargement des statistiques persistantes pour: ${user.id}`);
      
      // Récupérer les statistiques depuis la base de données
      const cloudStats = await CloudUserStatsService.getUserStats(user.id);
      
      if (cloudStats) {
        setStats(cloudStats);
        Logger.debug('✅ Statistiques persistantes chargées:', cloudStats);
      } else {
        setError('Impossible de charger les statistiques');
      }
    } catch (err) {
      Logger.error('❌ Erreur chargement statistiques persistantes:', err);
      setError('Erreur lors du chargement des statistiques');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  /**
   * Forcer la mise à jour des statistiques
   */
  const refreshStats = useCallback(async () => {
    if (!user?.id) return;

    try {
      Logger.debug(`🔄 Rafraîchissement forcé des statistiques pour: ${user.id}`);
      
      // Forcer le recalcul et la mise à jour
      await CloudUserStatsService.updateUserStats(user.id);
      
      // Recharger les statistiques mises à jour
      await loadStats(false);
      
      Logger.debug('✅ Statistiques rafraîchies avec succès');
    } catch (err) {
      Logger.error('❌ Erreur rafraîchissement statistiques:', err);
      setError('Erreur lors du rafraîchissement');
    }
  }, [user?.id, loadStats]);

  /**
   * Ajouter un badge à l'utilisateur
   */
  const addBadge = useCallback(async (badgeName: string) => {
    if (!user?.id) return false;

    try {
      Logger.debug(`🏆 Ajout du badge "${badgeName}" pour: ${user.id}`);
      
      const success = await CloudUserStatsService.addBadge(user.id, badgeName);
      
      if (success) {
        // Recharger les statistiques pour afficher le nouveau badge
        await loadStats(false);
        Logger.debug(`✅ Badge "${badgeName}" ajouté avec succès`);
        return true;
      } else {
        Logger.error(`❌ Échec ajout badge "${badgeName}"`);
        return false;
      }
    } catch (err) {
      Logger.error('❌ Erreur ajout badge:', err);
      return false;
    }
  }, [user?.id, loadStats]);

  /**
   * Mettre à jour l'activité utilisateur (streak)
   */
  const updateActivity = useCallback(async () => {
    if (!user?.id) return;

    try {
      Logger.debug(`📅 Mise à jour de l'activité pour: ${user.id}`);
      
      await CloudUserStatsService.updateUserActivity(user.id);
      
      // Recharger les statistiques pour obtenir le nouveau streak
      await loadStats(false);
      
      Logger.debug('✅ Activité mise à jour avec succès');
    } catch (err) {
      Logger.error('❌ Erreur mise à jour activité:', err);
    }
  }, [user?.id, loadStats]);

  // Charger automatiquement au montage et quand l'utilisateur change
  useEffect(() => {
    if (autoRefresh && user?.id) {
      loadStats();
    }
  }, [user?.id, autoRefresh, loadStats]);

  return {
    // Données
    stats,
    loading,
    error,
    
    // Actions
    loadStats,
    refreshStats,
    addBadge,
    updateActivity,
    
    // Utilitaires
    clearError: () => setError(null),
    hasStats: !!stats,
    isLoggedIn: !!user?.id
  };
};

/**
 * Hook pour le classement global
 */
export const useGlobalRanking = (limit: number = 10) => {
  const [ranking, setRanking] = useState<UserStatsDisplay[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRanking = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      Logger.debug(`🏆 Chargement du classement global (top ${limit})`);
      
      const globalRanking = await CloudUserStatsService.getGlobalRanking(limit);
      setRanking(globalRanking);
      
      Logger.debug(`✅ Classement chargé: ${globalRanking.length} utilisateurs`);
    } catch (err) {
      Logger.error('❌ Erreur chargement classement:', err);
      setError('Erreur lors du chargement du classement');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  // Charger automatiquement au montage
  useEffect(() => {
    loadRanking();
  }, [loadRanking]);

  return {
    ranking,
    loading,
    error,
    refresh: loadRanking,
    clearError: () => setError(null)
  };
};

/**
 * Hook pour calculer les statistiques en temps réel (sans les sauvegarder)
 */
export const useRealtimeStats = () => {
  const { user } = useUser();
  const [stats, setStats] = useState<UserStatsDisplay | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculateStats = useCallback(async () => {
    if (!user?.id) {
      setStats(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      Logger.debug(`Calcul des statistiques en temps réel pour: ${user.id}`);
      
      const realtimeStats = await CloudUserStatsService.calculateUserStats(user.id);
      
      if (realtimeStats) {
        setStats(realtimeStats);
        Logger.debug('Statistiques en temps réel calculées:', realtimeStats);
      } else {
        setError('Impossible de calculer les statistiques');
      }
    } catch (err) {
      Logger.error('Erreur calcul statistiques en temps réel:', err);
      setError('Erreur lors du calcul des statistiques');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  return {
    stats,
    loading,
    error,
    calculateStats,
    clearError: () => setError(null)
  };
};
