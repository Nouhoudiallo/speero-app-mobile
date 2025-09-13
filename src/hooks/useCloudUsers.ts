/**
 * Hook React pour la gestion des utilisateurs 100% Cloud
 */
import { useCallback, useEffect, useState } from 'react';
import { CloudUserService, type CloudUser, type UserStats } from '../services/cloudUserService';
import Logger from '../utils/logger';

export const useCloudUser = (userId?: string) => {
  const [user, setUser] = useState<CloudUser | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Charger le profil utilisateur
   */
  const loadUser = useCallback(async (targetUserId?: string) => {
    const id = targetUserId || userId;
    if (!id) return;

    setLoading(true);
    setError(null);

    try {
      const userData = await CloudUserService.getUserProfile(id);
      if (userData) {
        setUser(userData);
        
        // Charger aussi les statistiques
        const userStats = await CloudUserService.getUserStats(id);
        setStats(userStats);
      } else {
        setError('Utilisateur non trouvé');
      }
    } catch (err) {
      Logger.error('Erreur chargement utilisateur:', err);
      setError('Impossible de charger le profil utilisateur');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  /**
   * Mettre à jour le profil utilisateur
   */
  const updateUser = useCallback(async (updates: Partial<CloudUser>) => {
    if (!userId) return false;

    try {
      setError(null);
      const success = await CloudUserService.updateUserProfile(userId, updates);
      
      if (success) {
        // Recharger les données
        await loadUser();
        return true;
      } else {
        setError('Impossible de mettre à jour le profil');
        return false;
      }
    } catch (err) {
      Logger.error('Erreur mise à jour utilisateur:', err);
      setError('Erreur lors de la mise à jour');
      return false;
    }
  }, [userId, loadUser]);

  /**
   * Créer ou mettre à jour l'utilisateur
   */
  const createOrUpdateUser = useCallback(async (userData: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    avatar_url?: string;
    phone?: string;
  }) => {
    try {
      setError(null);
      const user = await CloudUserService.createOrUpdateUser(userData);
      
      if (user) {
        setUser(user);
        return user;
      } else {
        setError('Impossible de créer/mettre à jour l\'utilisateur');
        return null;
      }
    } catch (err) {
      Logger.error('Erreur création utilisateur:', err);
      setError('Erreur lors de la création');
      return null;
    }
  }, []);

  /**
   * Enregistrer une activité
   */
  const recordActivity = useCallback(async (activityType: 'login' | 'report_created' | 'report_confirmed' | 'profile_updated') => {
    if (!userId) return;

    try {
      await CloudUserService.recordUserActivity(userId, activityType);
    } catch (err) {
      Logger.error('Erreur enregistrement activité:', err);
    }
  }, [userId]);

  // Charger automatiquement au montage
  useEffect(() => {
    if (userId) {
      loadUser();
    }
  }, [loadUser, userId]);

  return {
    // Données
    user,
    stats,
    loading,
    error,
    
    // Actions
    loadUser,
    updateUser,
    createOrUpdateUser,
    recordActivity,
    
    // Utilitaires
    clearError: () => setError(null),
    refresh: () => loadUser()
  };
};

/**
 * Hook pour récupérer l'utilisateur actuellement connecté
 */
export const useCurrentUser = () => {
  const [user, setUser] = useState<CloudUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCurrentUser = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const userData = await CloudUserService.getCurrentUser();
      setUser(userData);
    } catch (err) {
      Logger.error('Erreur chargement utilisateur actuel:', err);
      setError('Impossible de charger l\'utilisateur actuel');
    } finally {
      setLoading(false);
    }
  }, []);

  const updateCurrentUser = useCallback(async (updates: Partial<CloudUser>) => {
    if (!user?.id) return false;

    try {
      setError(null);
      const success = await CloudUserService.updateUserProfile(user.id, updates);
      
      if (success) {
        await loadCurrentUser();
        return true;
      } else {
        setError('Impossible de mettre à jour le profil');
        return false;
      }
    } catch (err) {
      Logger.error('Erreur mise à jour utilisateur actuel:', err);
      setError('Erreur lors de la mise à jour');
      return false;
    }
  }, [user?.id, loadCurrentUser]);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  return {
    user,
    loading,
    error,
    updateUser: updateCurrentUser,
    refresh: loadCurrentUser,
    clearError: () => setError(null)
  };
};

/**
 * Hook pour les utilisateurs actifs (admin)
 */
export const useActiveUsers = (limit: number = 20) => {
  const [users, setUsers] = useState<CloudUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadActiveUsers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const activeUsers = await CloudUserService.getActiveUsers(limit);
      setUsers(activeUsers);
    } catch (err) {
      Logger.error('Erreur chargement utilisateurs actifs:', err);
      setError('Impossible de charger les utilisateurs actifs');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    loadActiveUsers();
  }, [loadActiveUsers]);

  return {
    users,
    loading,
    error,
    refresh: loadActiveUsers,
    clearError: () => setError(null)
  };
};
