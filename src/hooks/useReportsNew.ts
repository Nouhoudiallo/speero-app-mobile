/**
 * Hook unified pour les signalements - utilise maintenant 100% cloud
 * Alias vers useCloudReports pour compatibilité
 */
export { useCloudReports as useReports } from './useCloudReports';

// Export des autres hooks cloud pour compatibilité future
export { useCloudUserStats, useGlobalStats } from './useCloudReports';
