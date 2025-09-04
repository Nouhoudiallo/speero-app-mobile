// Services supprimés dans la migration cloud
// Toutes les confirmations sont maintenant gérées directement par CloudReportService

export const runConfirmationTests = async (): Promise<boolean> => {
  console.log('⚠️ Confirmation tests disabled - Cloud-native architecture');
  return true;
};

export const runBasicConfirmationTest = async (): Promise<boolean> => {
  console.log('⚠️ Basic confirmation test disabled - Cloud-native architecture');
  return true;
};

export const runPerformanceTest = async (): Promise<boolean> => {
  console.log('⚠️ Performance test disabled - Cloud-native architecture');
  return true;
};

export const runSyncTest = async (): Promise<boolean> => {
  console.log('⚠️ Sync test disabled - Cloud-native architecture');
  return true;
};

export const runEdgeCasesTest = async (): Promise<boolean> => {
  console.log('⚠️ Edge cases test disabled - Cloud-native architecture');
  return true;
};

export default {
  runConfirmationTests,
  runBasicConfirmationTest,
  runPerformanceTest,
  runSyncTest,
  runEdgeCasesTest
};
