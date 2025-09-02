import { useCallback, useEffect, useState } from 'react';
import type { Report, ReportCategory } from '../db/database';
import { ReportService } from '../services/reportServiceNew';
import { useUserSync } from './useUserSyncNew';

export function useReports(options?: {
  status?: 'pending' | 'in_progress' | 'resolved' | 'rejected';
  categoryId?: number;
  limit?: number;
}) {
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await ReportService.getReports(options);
      setReports(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching reports:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement des signalements');
    } finally {
      setIsLoading(false);
    }
  }, [options]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  return {
    reports,
    isLoading,
    error,
    refetch: fetchReports,
  };
}

export function useUserReports() {
  const { user } = useUserSync();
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
  }, [user?.id]); // Ajout de user.id comme dépendance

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
