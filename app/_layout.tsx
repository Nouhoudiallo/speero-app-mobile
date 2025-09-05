import { ClerkProvider } from "@clerk/clerk-expo";
import { tokenCache } from "@clerk/clerk-expo/token-cache";
import { Stack } from "expo-router";
import "../global.css";
import "../src/config/reanimated";
import { useUserSync } from "../src/hooks/useUserSync";
import { AuthDebugConsole } from "../src/components/AuthDebugConsole";

function AppContent() {
  // Hook pour synchroniser automatiquement l'utilisateur avec la base de données
  useUserSync();

  return (
    <>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack>
      
      {/* Debug Console - visible only in development */}
      {__DEV__ && <AuthDebugConsole visible={true} />}
    </>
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
