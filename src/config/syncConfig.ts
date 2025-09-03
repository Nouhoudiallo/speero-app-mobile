// Configuration pour la synchronisation automatique
export const SYNC_CONFIG = {
  // Délai avant la synchronisation initiale (en ms)
  INITIAL_SYNC_DELAY: 1000,
  
  // Intervalle de synchronisation périodique (en ms) - 5 minutes
  PERIODIC_SYNC_INTERVAL: 5 * 60 * 1000,
  
  // Délai minimum entre deux synchronisations (en ms) - 30 secondes
  MIN_SYNC_INTERVAL: 30 * 1000,
  
  // Délai avant synchronisation lors du retour en premier plan (en ms)
  FOREGROUND_SYNC_DELAY: 500,
  
  // Nombre maximum de tentatives de synchronisation en cas d'échec
  MAX_SYNC_RETRIES: 3,
  
  // Délai d'attente pour une requête de synchronisation (en ms)
  SYNC_TIMEOUT: 30 * 1000,
  
  // Taille des lots pour la synchronisation des signalements
  REPORTS_BATCH_SIZE: 5,
  
  // Messages de statut de synchronisation
  STATUS_MESSAGES: {
    SYNCING: '🔄 Synchronisation en cours...',
    SUCCESS: '✅ Données synchronisées',
    ERROR: '❌ Erreur de synchronisation',
    OFFLINE: '📴 Mode hors ligne',
    PENDING: '⏳ Synchronisation en attente...',
    NO_USER: '👤 Connexion utilisateur requise',
  }
} as const;

// Types pour la configuration
export type SyncStatus = keyof typeof SYNC_CONFIG.STATUS_MESSAGES;
