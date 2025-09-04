// Services supprimés dans la migration cloud
// Toutes les données sont maintenant gérées par les services cloud

export const runHybridTests = async (): Promise<boolean> => {
  console.log('⚠️ Hybrid tests disabled - Cloud-native architecture');
  return true;
};

export const testDrizzleService = async (): Promise<boolean> => {
  console.log('⚠️ Drizzle service test disabled - Cloud-native architecture');
  return true;
};

export const testHybridConfirmation = async (): Promise<boolean> => {
  console.log('⚠️ Hybrid confirmation test disabled - Cloud-native architecture');
  return true;
};

export const testSyncPerformance = async (): Promise<boolean> => {
  console.log('⚠️ Sync performance test disabled - Cloud-native architecture');
  return true;
};

export default {
  runHybridTests,
  testDrizzleService,
  testHybridConfirmation,
  testSyncPerformance
};
