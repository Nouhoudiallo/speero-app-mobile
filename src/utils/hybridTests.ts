import Logger from '../utils/logger';
// Services supprimés dans la migration cloud
// Toutes les données sont maintenant gérées par les services cloud

export const runHybridTests = async (): Promise<boolean> => {
  Logger.warn('⚠️ Hybrid tests disabled - Cloud-native architecture');
  return true;
};

export const testDrizzleService = async (): Promise<boolean> => {
  Logger.warn('⚠️ Drizzle service test disabled - Cloud-native architecture');
  return true;
};

export const testHybridConfirmation = async (): Promise<boolean> => {
  Logger.warn('⚠️ Hybrid confirmation test disabled - Cloud-native architecture');
  return true;
};

export const testSyncPerformance = async (): Promise<boolean> => {
  Logger.warn('⚠️ Sync performance test disabled - Cloud-native architecture');
  return true;
};

export default {
  runHybridTests,
  testDrizzleService,
  testHybridConfirmation,
  testSyncPerformance
};
