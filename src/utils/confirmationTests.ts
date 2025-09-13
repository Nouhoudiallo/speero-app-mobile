import Logger from '../utils/logger';
// Services supprimés dans la migration cloud
// Toutes les confirmations sont maintenant gérées directement par CloudReportService

export const runConfirmationTests = async (): Promise<boolean> => {
  Logger.warn('⚠️ Confirmation tests disabled - Cloud-native architecture');
  return true;
};

export const runBasicConfirmationTest = async (): Promise<boolean> => {
  Logger.warn('⚠️ Basic confirmation test disabled - Cloud-native architecture');
  return true;
};

export const runPerformanceTest = async (): Promise<boolean> => {
  Logger.warn('⚠️ Performance test disabled - Cloud-native architecture');
  return true;
};

export const runSyncTest = async (): Promise<boolean> => {
  Logger.warn('⚠️ Sync test disabled - Cloud-native architecture');
  return true;
};

export const runEdgeCasesTest = async (): Promise<boolean> => {
  Logger.warn('⚠️ Edge cases test disabled - Cloud-native architecture');
  return true;
};

export default {
  runConfirmationTests,
  runBasicConfirmationTest,
  runPerformanceTest,
  runSyncTest,
  runEdgeCasesTest
};
