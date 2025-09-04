/**
 * Hook React pour les signalements 100% Cloud
 * Remplace tous les hooks locaux/hybrides
 */
import { useUser } from '@clerk/clerk-expo';
import { useCallback, useEffect, useState } from 'react';
import { CloudReportService, type CloudReport } from '../services/cloudReportService';

export const useCloudReports = (filters?: {
  category?: string;
  status?: string;
  limit?: number;
  allUsers?: boolean; // Nouveau: pour récupérer tous les signalements
}) => {
  const { user } = useUser();
  const [reports, setReports] = useState<CloudReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  /**
   * Charger les signalements depuis le cloud
   */
  const loadReports = useCallback(async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    }
    setError(null);

    try {
      // Si allUsers=true, récupérer tous les signalements mais avec l'userId pour les confirmations
      const cloudReports = await CloudReportService.getReports(filters, filters?.allUsers ? user?.id : user?.id);
      setReports(cloudReports);
    } catch (err) {
      console.error('Erreur chargement signalements:', err);
      setError('Impossible de charger les signalements');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [JSON.stringify(filters || {}), user?.id, filters?.allUsers]); // Ajouter allUsers aux dépendances

  /**
   * Actualiser les données (pull-to-refresh)
   */
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadReports(false);
  }, [loadReports]);

  /**
   * Créer un nouveau signalement
   */
  const createReport = useCallback(async (reportData: {
    title: string;
    description: string;
    category_id: string;
    latitude: number;
    longitude: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }) => {
    try {
      setError(null);
      
      if (!user?.id) {
        setError('Utilisateur non connecté');
        return null;
      }
      
      const newReport = await CloudReportService.createReport(reportData, user.id);
      
      if (newReport) {
        // Actualiser la liste
        await loadReports(false);
        return newReport;
      } else {
        setError('Impossible de créer le signalement');
        return null;
      }
    } catch (err) {
      console.error('Erreur création signalement:', err);
      setError('Erreur lors de la création');
      return null;
    }
  }, [loadReports, user?.id]);

  /**
   * Confirmer un signalement
   */
  const confirmReport = useCallback(async (reportId: string) => {
    try {
      setError(null);
      
      if (!user?.id) {
        setError('Utilisateur non connecté');
        return false;
      }
      
      const result = await CloudReportService.confirmReport(reportId, user.id);
      
      if (!result.success) {
        if (result.alreadyConfirmed) {
          setError('Vous avez déjà confirmé ce signalement');
          return false;
        } else {
          setError(result.error || 'Impossible de confirmer le signalement');
          return false;
        }
      }

      // Mettre à jour localement l'état
      setReports(prev => prev.map(report => 
        report.id === reportId 
          ? { 
              ...report, 
              is_confirmed_by_user: true,
              confirmation_count: (report.confirmation_count || 0) + 1
            }
          : report
      ));
      return true;
    } catch (err) {
      console.error('Erreur confirmation signalement:', err);
      setError('Erreur lors de la confirmation');
      return false;
    }
  }, [user?.id]);

  /**
   * Supprimer un signalement
   */
  const deleteReport = useCallback(async (reportId: string) => {
    try {
      setError(null);
      
      if (!user?.id) {
        setError('Utilisateur non connecté');
        return false;
      }
      
      const success = await CloudReportService.deleteReport(reportId, user.id);
      
      if (success) {
        // Retirer de la liste locale
        setReports(prev => prev.filter(report => report.id !== reportId));
        return true;
      } else {
        setError('Impossible de supprimer le signalement');
        return false;
      }
    } catch (err) {
      console.error('Erreur suppression signalement:', err);
      setError('Erreur lors de la suppression');
      return false;
    }
  }, [user?.id]);

  // Charger au montage et quand les filtres changent
  useEffect(() => {
    loadReports();
  }, [loadReports]);

  return {
    // Données
    reports,
    loading,
    error,
    refreshing,
    
    // Actions
    loadReports,
    refresh,
    createReport,
    confirmReport,
    deleteReport,
    
    // Utilitaires
    clearError: () => setError(null)
  };
};

/**
 * Hook pour récupérer TOUS les signalements (pour la carte et vue globale)
 */
export const useAllCloudReports = (filters?: {
  category?: string;
  status?: string;
  limit?: number;
}) => {
  return useCloudReports({ ...filters, allUsers: true });
};

/**
 * Hook pour les statistiques utilisateur cloud
 */
export const useCloudUserStats = () => {
  const { user } = useUser();
  const [stats, setStats] = useState({
    totalReports: 0,
    totalConfirmations: 0,
    recentReports: 0
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    if (!user?.id) {
      setStats({ totalReports: 0, totalConfirmations: 0, recentReports: 0 });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const userStats = await CloudReportService.getUserStats(user.id);
      setStats(userStats);
    } catch (err) {
      console.error('Erreur chargement statistiques:', err);
      setError('Impossible de charger les statistiques');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return {
    stats,
    loading,
    error,
    refresh: loadStats,
    clearError: () => setError(null)
  };
};

/**
 * Hook pour les statistiques globales de l'application
 */
export const useGlobalStats = () => {
  const [stats, setStats] = useState({
    totalReports: 0,
    totalUsers: 0,
    totalConfirmations: 0,
    reportsToday: 0,
    activeReports: 0,
    resolvedReports: 0
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const globalStats = await CloudReportService.getGlobalStats();
      setStats(globalStats);
    } catch (err) {
      console.error('Erreur chargement statistiques globales:', err);
      setError('Impossible de charger les statistiques globales');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return {
    stats,
    loading,
    error,
    refresh: loadStats,
    clearError: () => setError(null)
  };
};
