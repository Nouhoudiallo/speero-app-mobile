import { getDatabase } from '../db/database';

export class DatabaseDebugService {
  
  /**
   * Lister toutes les tables de la base de données
   */
  static listAllTables(): string[] {
    try {
      const db = getDatabase();
      const tables = db.getAllSync(`
        SELECT name FROM sqlite_master 
        WHERE type='table' 
        ORDER BY name
      `) as any[];
      
      const tableNames = tables.map(table => table.name);
      console.log('📋 Tables dans la base de données:', tableNames);
      return tableNames;
    } catch (error) {
      console.error('Erreur lors de la liste des tables:', error);
      return [];
    }
  }
  
  /**
   * Obtenir la structure d'une table
   */
  static getTableSchema(tableName: string): any[] {
    try {
      const db = getDatabase();
      const schema = db.getAllSync(`PRAGMA table_info(${tableName})`);
      console.log(`📊 Structure de la table ${tableName}:`, schema);
      return schema as any[];
    } catch (error) {
      console.error(`Erreur lors de la récupération du schéma de ${tableName}:`, error);
      return [];
    }
  }
  
  /**
   * Vérifier si une table existe
   */
  static tableExists(tableName: string): boolean {
    try {
      const db = getDatabase();
      const result = db.getFirstSync(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name=?
      `, [tableName]);
      
      const exists = !!result;
      console.log(`🔍 Table ${tableName} existe: ${exists}`);
      return exists;
    } catch (error) {
      console.error(`Erreur lors de la vérification de la table ${tableName}:`, error);
      return false;
    }
  }
  
  /**
   * Compter les enregistrements dans une table
   */
  static countRecords(tableName: string): number {
    try {
      const db = getDatabase();
      const result = db.getFirstSync(`SELECT COUNT(*) as count FROM ${tableName}`) as any;
      const count = result?.count || 0;
      console.log(`📊 Nombre d'enregistrements dans ${tableName}: ${count}`);
      return count;
    } catch (error) {
      console.error(`Erreur lors du comptage dans ${tableName}:`, error);
      return 0;
    }
  }
  
  /**
   * Diagnostique complet de la base de données
   */
  static runDiagnostics(): void {
    console.log('🔍 === DIAGNOSTIQUE DE LA BASE DE DONNÉES ===');
    
    // Lister toutes les tables
    const tables = this.listAllTables();
    
    // Vérifier les tables importantes
    const importantTables = ['users', 'reports', 'report_confirmations', 'report_categories'];
    
    importantTables.forEach(table => {
      const exists = this.tableExists(table);
      if (exists) {
        this.getTableSchema(table);
        this.countRecords(table);
      } else {
        console.log(`❌ Table ${table} manquante`);
      }
    });
    
    console.log('🔍 === FIN DU DIAGNOSTIQUE ===');
  }
}
