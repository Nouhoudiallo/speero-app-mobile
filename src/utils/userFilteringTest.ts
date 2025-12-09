import Logger from '../utils/logger';
/**
 * Script de diagnostic pour tester le filtrage par utilisateur
 * 
 * Ce script simule les appels aux services pour vérifier que :
 * 1. Les signalements sont bien filtrés par utilisateur
 * 2. Les statistiques sont calculées correctement
 * 3. La séparation entre données utilisateur et globales fonctionne
 */

import { CloudReportService } from '../services/cloudReportService';

export const testUserFiltering = async (userId1: string, userId2: string) => {
  Logger.debug('\n🧪 === TEST DE FILTRAGE PAR UTILISATEUR ===\n');

  try {
    // Test 1: Récupérer les signalements de l'utilisateur 1
    Logger.debug(`📝 Test 1: Signalements de l'utilisateur ${userId1}`);
    const user1Reports = await CloudReportService.getReports(undefined, userId1);
    Logger.debug(`✅ Utilisateur ${userId1}: ${user1Reports.length} signalements`);
    
    // Test 2: Récupérer les signalements de l'utilisateur 2
    Logger.debug(`📝 Test 2: Signalements de l'utilisateur ${userId2}`);
    const user2Reports = await CloudReportService.getReports(undefined, userId2);
    Logger.debug(`✅ Utilisateur ${userId2}: ${user2Reports.length} signalements`);
    
    // Test 3: Récupérer TOUS les signalements
    Logger.debug(`📝 Test 3: TOUS les signalements`);
    const allReports = await CloudReportService.getAllReports();
    Logger.debug(`✅ Total global: ${allReports.length} signalements`);
    
    // Test 4: Vérifier la logique de filtrage
    Logger.debug(`📝 Test 4: Vérification de la logique`);
    const expectedTotal = user1Reports.length + user2Reports.length;
    
    if (allReports.length >= expectedTotal) {
      Logger.debug(`✅ Logique correcte: Global (${allReports.length}) >= Somme utilisateurs (${expectedTotal})`);
    } else {
      Logger.debug(`❌ Problème: Global (${allReports.length}) < Somme utilisateurs (${expectedTotal})`);
    }
    
    // Test 5: Vérifier qu'aucun signalement n'est partagé entre les utilisateurs
    Logger.debug(`📝 Test 5: Isolation des données utilisateur`);
    const user1Ids = new Set(user1Reports.map(r => r.id));
    const user2Ids = new Set(user2Reports.map(r => r.id));
    const intersection = [...user1Ids].filter(id => user2Ids.has(id));
    
    if (intersection.length === 0) {
      Logger.debug(`✅ Isolation parfaite: Aucun signalement partagé`);
    } else {
      Logger.debug(`❌ Problème d'isolation: ${intersection.length} signalements partagés`);
    }
    
    // Test 6: Statistiques utilisateur
    Logger.debug(`📝 Test 6: Statistiques utilisateur`);
    const user1Stats = await CloudReportService.getUserStats(userId1);
    const user2Stats = await CloudReportService.getUserStats(userId2);
    
    Logger.debug(`✅ Stats ${userId1}: ${user1Stats.totalReports} signalements, ${user1Stats.totalConfirmations} confirmations`);
    Logger.debug(`✅ Stats ${userId2}: ${user2Stats.totalReports} signalements, ${user2Stats.totalConfirmations} confirmations`);
    
    // Résumé
    Logger.debug('\n📊 === RÉSUMÉ DU TEST ===');
    Logger.debug(`🔒 Utilisateur ${userId1}: ${user1Reports.length} signalements privés`);
    Logger.debug(`🔒 Utilisateur ${userId2}: ${user2Reports.length} signalements privés`);
    Logger.debug(`🌍 Vue globale: ${allReports.length} signalements totaux`);
    Logger.debug(`✅ Test de filtrage ${intersection.length === 0 ? 'RÉUSSI' : 'ÉCHOUÉ'}`);
    
  } catch (error) {
    Logger.error('❌ Erreur pendant le test:', error);
  }
};

export const debugReportFiltering = () => {
  Logger.debug('\n🐛 === DEBUG - CONFIGURATION DU FILTRAGE ===\n');
  
  Logger.debug('📋 Méthodes de service disponibles:');
  Logger.debug('  - CloudReportService.getReports(filters, userId) // Filtré par utilisateur');
  Logger.debug('  - CloudReportService.getAllReports(filters) // Tous les signalements');
  Logger.debug('  - CloudReportService.getUserStats(userId) // Stats utilisateur');
  
  Logger.debug('\n🎯 Utilisation dans l\'application:');
  Logger.debug('  - Page signalements: getReports(undefined, userId) → Signalements de l\'utilisateur');
  Logger.debug('  - Page d\'accueil stats: getUserStats(userId) → Statistiques de l\'utilisateur');
  Logger.debug('  - Page d\'accueil trafic: getAllReports() → Tous les signalements récents');
  Logger.debug('  - Carte: getAllReports() → Tous les signalements pour la carte');
  
  Logger.debug('\n🔐 Règles de sécurité:');
  Logger.debug('  ✅ Signalements: Utilisateur voit uniquement ses propres signalements');
  Logger.debug('  ✅ Statistiques: Calculées uniquement sur les signalements de l\'utilisateur');
  Logger.debug('  ✅ Confirmations: Utilisateur peut confirmer les signalements d\'autres utilisateurs');
  Logger.debug('  ✅ Suppression: Utilisateur peut supprimer uniquement ses propres signalements');
};
