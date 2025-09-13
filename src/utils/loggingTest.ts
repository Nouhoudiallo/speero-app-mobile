/**
 * Test du système de logging centralisé
 * Ce fichier peut être supprimé - il sert juste à tester le Logger
 */

import Logger from '../utils/logger';

export const testLoggingSystem = () => {
  console.log('=== TEST DU SYSTÈME DE LOGGING ===');
  
  // En développement, tous ces logs s'affichent
  Logger.debug('🔍 Log de debug - visible en DEV seulement');
  Logger.info('ℹ️ Log d\'info - visible en DEV seulement'); 
  Logger.warn('⚠️ Log d\'avertissement - TOUJOURS visible');
  Logger.error('❌ Log d\'erreur - TOUJOURS visible');
  
  // Méthodes spécialisées
  Logger.auth('🔐 Log d\'authentification');
  Logger.sync('🔄 Log de synchronisation');
  Logger.api('🌐 Log d\'API');
  Logger.db('🗄️ Log de base de données');
  
  console.log('=== En production, seuls les logs WARN et ERROR apparaîtront ===');
};

// Fonction pour tester avec des données
export const testLoggingWithData = () => {
  const userData = { id: '123', email: 'test@example.com' };
  const error = new Error('Erreur de test');
  
  Logger.debug('Données utilisateur chargées', userData);
  Logger.info('Processus terminé avec succès');
  Logger.warn('Tentative de reconnexion', { attempt: 3 });
  Logger.error('Erreur critique détectée', error);
};
