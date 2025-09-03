import { ClerkProvider } from "@clerk/clerk-expo";
import { tokenCache } from "@clerk/clerk-expo/token-cache";
import { Stack } from "expo-router";
import { Text, View } from "react-native";
import "../global.css";
import SyncOverlay from "../src/components/SyncOverlay";
import "../src/config/reanimated";
import { useDatabaseInit } from "../src/hooks/useDatabaseInit";

function AppContent() {
  const { isInitialized, isInitializing, error } = useDatabaseInit();

  if (isInitializing) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50">
        <Text className="text-lg text-gray-600">Initialisation de l'application...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50 p-6">
        <Text className="text-lg text-red-600 text-center mb-4">Erreur d'initialisation</Text>
        <Text className="text-gray-600 text-center">{error}</Text>
      </View>
    );
  }

  if (!isInitialized) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50">
        <Text className="text-lg text-gray-600">Préparation de l'application...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      
      {/* Overlay de synchronisation - s'affiche seulement pendant la sync */}
      <SyncOverlay showOnlyDuringSync={true} />
    </View>
  );
}

export default function RootLayout() {
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

  if (!publishableKey) {
    throw new Error(
      "Missing Publishable Key. Please set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in your .env"
    );
  }

  return (
    <ClerkProvider 
      tokenCache={tokenCache} 
      publishableKey={publishableKey}
      telemetry={false}
    >
      <AppContent />
    </ClerkProvider>
  );
}
