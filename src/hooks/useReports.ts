import { useEffect, useState } from 'react';
import type { NewReport, Report, ReportCategory } from '../db/schema';
import { ReportService } from '../services/reportService';
import { useUserSync } from './useUserSync';

export const useReports = () => {
  const { dbUser } = useUserSync();
  const [reports, setReports] = useState<Report[]>([]);
  const [categories, setCategories] = useState<ReportCategory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Charger les catégories au montage
  useEffect(() => {
    loadCategories();
  }, []);

  // Charger les signalements de l'utilisateur
  useEffect(() => {
    if (dbUser) {
      loadUserReports();
    }
  }, [dbUser]);

  const loadCategories = async () => {
    try {
      const categoriesData = await ReportService.getReportCategories();
      setCategories(categoriesData);
    } catch (err) {
      console.error('Error loading categories:', err);
      setError('Erreur lors du chargement des catégories');
    }
  };

  const loadUserReports = async () => {
    if (!dbUser) return;

    setIsLoading(true);
    try {
      const userReports = await ReportService.getUserReports(dbUser.id);
      setReports(userReports);
    } catch (err) {
      console.error('Error loading user reports:', err);
      setError('Erreur lors du chargement des signalements');
    } finally {
      setIsLoading(false);
    }
  };

  const createReport = async (reportData: Omit<NewReport, 'id' | 'createdAt' | 'updatedAt' | 'reporterId'>) => {
    if (!dbUser) {
      setError('Utilisateur non connecté');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const newReport = await ReportService.createReport({
        ...reportData,
        reporterId: dbUser.id,
      });

      if (newReport) {
        // Recharger les signalements
        await loadUserReports();
        return newReport;
      } else {
        setError('Erreur lors de la création du signalement');
        return null;
      }
    } catch (err) {
      console.error('Error creating report:', err);
      setError('Erreur lors de la création du signalement');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const getReportById = async (reportId: number) => {
    try {
      return await ReportService.getReportById(reportId);
    } catch (err) {
      console.error('Error getting report:', err);
      setError('Erreur lors de la récupération du signalement');
      return null;
    }
  };

  const getCategoriesByType = async (type: 'user' | 'content' | 'behavior') => {
    try {
      return await ReportService.getCategoriesByType(type);
    } catch (err) {
      console.error('Error getting categories by type:', err);
      setError('Erreur lors du chargement des catégories');
      return [];
    }
  };

  const searchReports = async (searchParams: {
    status?: string;
    type?: string;
    category?: string;
    priority?: string;
    severity?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => {
    if (!dbUser) return [];

    setIsLoading(true);
    try {
      const searchResults = await ReportService.searchReports({
        ...searchParams,
        reporterId: dbUser.id,
      });
      return searchResults;
    } catch (err) {
      console.error('Error searching reports:', err);
      setError('Erreur lors de la recherche');
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  const getUserReportsCount = async () => {
    if (!dbUser) return 0;

    try {
      return await ReportService.getUserReportsCount(dbUser.id);
    } catch (err) {
      console.error('Error getting reports count:', err);
      return 0;
    }
  };

  const refreshReports = async () => {
    await loadUserReports();
  };

  return {
    reports,
    categories,
    isLoading,
    error,
    createReport,
    getReportById,
    getCategoriesByType,
    searchReports,
    getUserReportsCount,
    refreshReports,
    clearError: () => setError(null),
  };
};
