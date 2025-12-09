/**
 * Utilitaires pour le formatage des nombres
 */

/**
 * Formate un nombre pour l'affichage (K, M pour les grands nombres)
 */
export const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1).replace('.0', '') + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace('.0', '') + 'K';
  }
  return num.toString();
};

/**
 * Formate un pourcentage
 */
export const formatPercentage = (value: number, total: number): string => {
  if (total === 0) return '0%';
  return Math.round((value / total) * 100) + '%';
};

/**
 * Formate une durée en texte lisible
 */
export const formatDuration = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (remainingMinutes === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${remainingMinutes}min`;
};

/**
 * Calcule la différence de temps en minutes
 */
export const getMinutesDifference = (date: string | Date): number => {
  const now = new Date();
  const targetDate = typeof date === 'string' ? new Date(date) : date;
  return Math.floor((now.getTime() - targetDate.getTime()) / (1000 * 60));
};

/**
 * Formate un nombre avec séparateur de milliers
 */
export const formatNumberWithCommas = (num: number): string => {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
};

/**
 * Calcule la croissance en pourcentage entre deux valeurs
 */
export const calculateGrowthPercentage = (current: number, previous: number): string => {
  if (previous === 0) {
    return current > 0 ? '+∞%' : '0%';
  }
  
  const growthRate = ((current - previous) / previous) * 100;
  const sign = growthRate > 0 ? '+' : '';
  return `${sign}${Math.round(growthRate)}%`;
};

/**
 * Formate une distance en kilomètres ou mètres
 */
export const formatDistance = (meters: number): string => {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1).replace('.0', '')} km`;
  }
  return `${Math.round(meters)} m`;
};

/**
 * Calcule la distance entre deux points géographiques (en mètres)
 * Utilise la formule de Haversine
 */
export const calculateDistance = (
  lat1: number, 
  lon1: number, 
  lat2: number, 
  lon2: number
): number => {
  const R = 6371e3; // rayon de la terre en mètres
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // en mètres
};
