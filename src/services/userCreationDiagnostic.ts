/**
 * 🔍 OUTIL DE DIAGNOSTIC EN TEMPS RÉEL - Ajout d'Utilisateurs
 * Cet outil permet de diagnostiquer les problèmes d'ajout d'utilisateurs
 * directement depuis l'application
 */

import Logger from '../utils/logger';

export class UserCreationDiagnostic {
  
  /**
   * Exécuter un diagnostic complet du système d'ajout d'utilisateurs
   */
  static async runCompleteDiagnostic(): Promise<DiagnosticResult> {
    Logger.debug('🔍 Début du diagnostic système d\'ajout d\'utilisateurs...');
    
    const results: DiagnosticResult = {
      timestamp: new Date().toISOString(),
      supabaseConnection: false,
      userTableAccess: false,
      userStatsTableAccess: false,
      rlsStatus: 'unknown',
      clerkIntegration: false,
      issues: [],
      recommendations: []
    };

    try {
      // Test 1: Connexion Supabase
      results.supabaseConnection = await this.testSupabaseConnection();
      if (!results.supabaseConnection) {
        results.issues.push('Connexion Supabase échouée');
        results.recommendations.push('Vérifier les variables d\'environnement EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY');
      }

      // Test 2: Accès table users
      results.userTableAccess = await this.testUserTableAccess();
      if (!results.userTableAccess) {
        results.issues.push('Impossible d\'accéder à la table users');
        results.recommendations.push('Vérifier les permissions sur la table users');
      }

      // Test 3: Accès table user_stats
      results.userStatsTableAccess = await this.testUserStatsTableAccess();
      if (!results.userStatsTableAccess) {
        results.issues.push('Impossible d\'accéder à la table user_stats');
        results.recommendations.push('Vérifier les permissions sur la table user_stats');
      }

      // Test 4: Status RLS
      results.rlsStatus = await this.checkRLSStatus();
      if (results.rlsStatus === 'enabled_problematic') {
        results.issues.push('RLS activé avec politiques incompatibles Clerk');
        results.recommendations.push('Exécuter le script FIX_USER_CREATION_COMPLETE.sql');
      }

      // Test 5: Intégration Clerk
      results.clerkIntegration = await this.testClerkIntegration();
      if (!results.clerkIntegration) {
        results.issues.push('Problème d\'intégration Clerk');
        results.recommendations.push('Vérifier la configuration Clerk et les imports');
      }

      Logger.debug('✅ Diagnostic terminé:', results);
      return results;

    } catch (error) {
      Logger.error('Erreur lors du diagnostic:', error);
      results.issues.push(`Erreur diagnostic: ${error}`);
      return results;
    }
  }

  /**
   * Tester la connexion Supabase
   */
  private static async testSupabaseConnection(): Promise<boolean> {
    try {
      const { SupabaseService } = await import('./supabaseService');
      const supabase = SupabaseService.getClient();
      
      const { error } = await supabase
        .from('users')
        .select('count', { count: 'exact', head: true });

      return !error;
    } catch (error) {
      Logger.error('❌ Test connexion Supabase:', error);
      return false;
    }
  }

  /**
   * Tester l'accès à la table users
   */
  private static async testUserTableAccess(): Promise<boolean> {
    try {
      const { SupabaseService } = await import('./supabaseService');
      const supabase = SupabaseService.getClient();
      
      const { data, error } = await supabase
        .from('users')
        .select('id')
        .limit(1);

      return !error;
    } catch (error) {
      Logger.error('❌ Test accès table users:', error);
      return false;
    }
  }

  /**
   * Tester l'accès à la table user_stats
   */
  private static async testUserStatsTableAccess(): Promise<boolean> {
    try {
      const { SupabaseService } = await import('./supabaseService');
      const supabase = SupabaseService.getClient();
      
      const { data, error } = await supabase
        .from('user_stats')
        .select('user_id')
        .limit(1);

      return !error;
    } catch (error) {
      Logger.error('❌ Test accès table user_stats:', error);
      return false;
    }
  }

  /**
   * Vérifier le status RLS
   */
  private static async checkRLSStatus(): Promise<'enabled_problematic' | 'disabled' | 'unknown'> {
    try {
      const { SupabaseService } = await import('./supabaseService');
      const supabase = SupabaseService.getClient();
      
      // Tentative d'insertion test
      const testUserId = `diagnostic_test_${Date.now()}`;
      const { error } = await supabase
        .from('user_stats')
        .insert({
          user_id: testUserId,
          total_reports: 0,
          total_confirmations: 0,
          recent_reports: 0,
          rank_position: 1,
          user_level: 1,
          badges: [],
          points: 0,
          streak_days: 0
        });

      // Nettoyer le test
      await supabase.from('user_stats').delete().eq('user_id', testUserId);

      if (error?.code === '42501') {
        return 'enabled_problematic';
      } else if (!error) {
        return 'disabled';
      } else {
        return 'unknown';
      }
    } catch (error) {
      Logger.error('❌ Test RLS status:', error);
      return 'unknown';
    }
  }

  /**
   * Tester l'intégration Clerk
   */
  private static async testClerkIntegration(): Promise<boolean> {
    try {
      const { useAuth } = await import('@clerk/clerk-expo');
      return typeof useAuth === 'function';
    } catch (error) {
      Logger.error('❌ Test intégration Clerk:', error);
      return false;
    }
  }

  /**
   * Diagnostic rapide pour debug en temps réel
   */
  static async quickDiagnostic(): Promise<string[]> {
    const issues: string[] = [];

    // Test connexion
    if (!(await this.testSupabaseConnection())) {
      issues.push('🔴 Connexion Supabase échouée');
    } else {
      issues.push('🟢 Connexion Supabase OK');
    }

    // Test RLS
    const rlsStatus = await this.checkRLSStatus();
    if (rlsStatus === 'enabled_problematic') {
      issues.push('🔴 RLS problématique détecté');
    } else if (rlsStatus === 'disabled') {
      issues.push('🟢 RLS correctement configuré');
    } else {
      issues.push('🟡 Status RLS indéterminé');
    }

    // Test table access
    if (!(await this.testUserTableAccess())) {
      issues.push('🔴 Accès table users impossible');
    } else {
      issues.push('🟢 Accès table users OK');
    }

    if (!(await this.testUserStatsTableAccess())) {
      issues.push('🔴 Accès table user_stats impossible');
    } else {
      issues.push('🟢 Accès table user_stats OK');
    }

    return issues;
  }
}

export interface DiagnosticResult {
  timestamp: string;
  supabaseConnection: boolean;
  userTableAccess: boolean;
  userStatsTableAccess: boolean;
  rlsStatus: 'enabled_problematic' | 'disabled' | 'unknown';
  clerkIntegration: boolean;
  issues: string[];
  recommendations: string[];
}
