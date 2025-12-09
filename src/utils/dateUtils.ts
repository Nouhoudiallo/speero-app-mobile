import Logger from './logger';
/**
 * Utilitaires pour la gestion et le formatage des dates
 */

export const formatRelativeTime = (dateString: string): string => {
  // Vérifier si la dateString est valide
  if (!dateString || typeof dateString !== 'string') {
    return 'Temps inconnu';
  }

  const now = new Date();
  const date = new Date(dateString);
  
  // Vérifier si la date est valide
  if (isNaN(date.getTime())) {
    Logger.warn('Invalid date string:', dateString);
    return 'Temps inconnu';
  }

  const diffMs = now.getTime() - date.getTime();
  
  // Vérifier si la différence est valide
  if (isNaN(diffMs) || diffMs < 0) {
    return 'À l\'instant';
  }

  const diffMins = Math.floor(diffMs / (1000 * 60));
  
  if (diffMins < 1) return 'À l\'instant';
  if (diffMins < 60) return `Il y a ${diffMins} min`;
  
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `Il y a ${diffHours}h`;
  
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `Il y a ${diffDays}j`;
  
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 4) return `Il y a ${diffWeeks} semaine${diffWeeks > 1 ? 's' : ''}`;
  
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `Il y a ${diffMonths} mois`;
  
  const diffYears = Math.floor(diffDays / 365);
  return `Il y a ${diffYears} an${diffYears > 1 ? 's' : ''}`;
};

export const formatDate = (dateString: string, format: 'short' | 'long' | 'datetime' = 'short'): string => {
  if (!dateString || typeof dateString !== 'string') {
    return 'Date inconnue';
  }

  const date = new Date(dateString);
  
  if (isNaN(date.getTime())) {
    Logger.warn('Invalid date string:', dateString);
    return 'Date inconnue';
  }

  switch (format) {
    case 'short':
      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    
    case 'long':
      return date.toLocaleDateString('fr-FR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    
    case 'datetime':
      return date.toLocaleString('fr-FR');
    
    default:
      return date.toLocaleDateString('fr-FR');
  }
};

export const isValidDate = (dateString: string): boolean => {
  if (!dateString || typeof dateString !== 'string') {
    return false;
  }
  
  const date = new Date(dateString);
  return !isNaN(date.getTime());
};

export const getCurrentDate = (): string => {
  return new Date().toISOString();
};

export const addDays = (dateString: string, days: number): string => {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return getCurrentDate();
  }
  
  date.setDate(date.getDate() + days);
  return date.toISOString();
};
