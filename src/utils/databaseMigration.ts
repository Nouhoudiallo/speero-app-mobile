import Logger from '../utils/logger';
// Database locale supprimée dans la migration cloud
// Toutes les données sont maintenant dans Supabase

export const migrateDatabaseSchema = async (): Promise<boolean> => {
  Logger.warn('⚠️ Database migration disabled - Cloud-native architecture');
  return true;
};

export const addSyncColumns = async (): Promise<boolean> => {
  Logger.warn('⚠️ Sync columns not needed - Cloud-native architecture');
  return true;
};

export const addBadgesTable = async (): Promise<boolean> => {
  Logger.warn('⚠️ Badges table not needed locally - Cloud-native architecture');
  return true;
};

export const addUserStatsTable = async (): Promise<boolean> => {
  Logger.warn('⚠️ User stats table not needed locally - Cloud-native architecture');
  return true;
};

export class DatabaseMigrationUtils {
  static async migrateReportConfirmationsTable(): Promise<boolean> {
    Logger.warn('⚠️ Report confirmations migration disabled - Cloud-native architecture');
    return true;
  }
  
  static checkTableStructure(): any {
    Logger.warn('⚠️ Table structure check disabled - Cloud-native architecture');
    return { columns: [], rowCount: 0, hasV2Structure: true };
  }
  
  static async cleanupConfirmations(): Promise<number> {
    Logger.warn('⚠️ Confirmations cleanup disabled - Cloud-native architecture');
    return 0;
  }
}

export default DatabaseMigrationUtils;
