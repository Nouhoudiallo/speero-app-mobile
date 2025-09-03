import { useUser } from '@clerk/clerk-expo';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Report, ReportCategory } from '../db/database';
import { ReportService } from '../services/reportServiceNew';
import { SupabaseService } from '../services/supabaseService';
import { useUserSync } from './useUserSyncNew';

export interface CreateReportData {
  title: string;
  description: string;
  categoryId: number;
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  images?: string[];
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

export const useReports = (options: {
  userId?: string;
  status?: 'pending' | 'in_progress' | 'resolved' | 'rejected';
  categoryId?: number;
  limit?: number;
  sortBy?: 'created_at' | 'updated_at' | 'severity' | 'status';
  sortOrder?: 'ASC' | 'DESC';
} = {}) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useUser();

  // Options stables pour éviter les re-rendus
  const stableOptions = useMemo(() => ({ 
    ...options,
    sortBy: options.sortBy || 'created_at',
    sortOrder: options.sortOrder || 'DESC',
    limit: options.limit || 50
  }), [
    options.userId,
    options.status, 
    options.categoryId,
    options.limit,
    options.sortBy,
    options.sortOrder
  ]);

  const loadReports = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Essayer de synchroniser depuis le cloud d'abord si l'utilisateur est connecté
      if (user?.id && navigator.onLine) {
        try {
          await SupabaseService.fullSync(user.id);
        } catch (syncError) {
          console.log('Cloud sync failed, using local data:', syncError);
        }
      }
      
      const data = await ReportService.getReports(stableOptions);
      setReports(data);
    } catch (err) {
      console.error('Error loading reports:', err);
      setError('Erreur lors du chargement des signalements');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [stableOptions]);

  const refetch = async () => {
    await loadReports();
  };

  return {
    reports,
    isLoading,
    error,
    refetch
  };
};

export function useUserReports() {
  const { user } = useUserSync();
  const { user: clerkUser } = useUser();
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUserReports = useCallback(async () => {
    if (!user) {
      setReports([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      
      // Synchronisation automatique avant de charger les signalements utilisateur
      if (clerkUser?.id && navigator.onLine) {
        try {
          await SupabaseService.fullSync(clerkUser.id);
        } catch (syncError) {
          console.log('Auto-sync failed, using local data:', syncError);
        }
      }
      
      console.log('Fetching reports for user:', user.id);
      const data = await ReportService.getUserReports(user.id);
      console.log('Fetched user reports:', data.length);
      setReports(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching user reports:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement de vos signalements');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, clerkUser?.id]);

  useEffect(() => {
    fetchUserReports();
  }, [fetchUserReports]);

  return {
    reports,
    isLoading,
    error,
    refetch: fetchUserReports,
  };
}

export function useReportCategories() {
  const [categories, setCategories] = useState<ReportCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setIsLoading(true);
        const data = await ReportService.getReportCategories();
        setCategories(data);
        setError(null);
      } catch (err) {
        console.error('Error fetching categories:', err);
        setError(err instanceof Error ? err.message : 'Erreur lors du chargement des catégories');
      } finally {
        setIsLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return {
    categories,
    isLoading,
    error,
  };
}

export function useCreateReport() {
  const { user } = useUserSync();
  const { user: clerkUser } = useUser();
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createReport = async (reportData: {
    title: string;
    description: string;
    categoryId: number;
    location?: {
      latitude: number;
      longitude: number;
      address?: string;
    };
    images?: string[];
    severity?: 'low' | 'medium' | 'high' | 'critical';
  }): Promise<Report | null> => {
    if (!user) {
      setError('Vous devez être connecté pour créer un signalement');
      return null;
    }

    try {
      setIsCreating(true);
      setError(null);
      
      const report = await ReportService.createReport({
        ...reportData,
        userId: user.id,
      });

      // Synchroniser vers le cloud après création du signalement
      if (report && clerkUser?.id && navigator.onLine) {
        try {
          await SupabaseService.syncReportsToCloud(clerkUser.id);
          console.log('✅ Report synced to cloud after creation');
        } catch (syncError) {
          console.log('⚠️ Failed to sync report to cloud:', syncError);
          // Ne pas échouer la création si la sync échoue
        }
      }

      return report;
    } catch (err) {
      console.error('Error creating report:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la création du signalement');
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  return {
    createReport,
    isCreating,
    error,
  };
}

export function useReportStatistics() {
  const { user } = useUserSync();
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (userId?: string) => {
    try {
      setIsLoading(true);
      const data = await ReportService.getReportStatistics(userId || user?.id);
      setStats(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching report statistics:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement des statistiques');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    isLoading,
    error,
    refetch: () => fetchStats(),
  };
}

export function useSearchReports() {
  const [results, setResults] = useState<Report[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = async (searchTerm: string, options?: {
    categoryId?: number;
    status?: 'pending' | 'in_progress' | 'resolved' | 'rejected';
    limit?: number;
  }): Promise<void> => {
    if (!searchTerm.trim()) {
      setResults([]);
      return;
    }

    try {
      setIsSearching(true);
      setError(null);
      
      const searchResults = await ReportService.searchReports(searchTerm, options);
      setResults(searchResults);
    } catch (err) {
      console.error('Error searching reports:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la recherche');
    } finally {
      setIsSearching(false);
    }
  };

  const clearSearch = () => {
    setResults([]);
    setError(null);
  };

  return {
    results,
    isSearching,
    error,
    search,
    clearSearch,
  };
}

// Hook pour les statistiques globales du système
export function useSystemStatistics() {
  const [systemStats, setSystemStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSystemStats = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await ReportService.getSystemStatistics();
      setSystemStats(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching system statistics:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement des statistiques système');
      setSystemStats(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSystemStats();
    
    // Rafraîchir toutes les 30 secondes
    const interval = setInterval(fetchSystemStats, 30000);
    return () => clearInterval(interval);
  }, [fetchSystemStats]);

  return {
    systemStats,
    isLoading,
    error,
    refetch: fetchSystemStats,
  };
}
