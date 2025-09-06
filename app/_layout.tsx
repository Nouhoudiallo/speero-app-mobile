import { ClerkProvider } from "@clerk/clerk-expo";
import { tokenCache } from "@clerk/clerk-expo/token-cache";
import * as Linking from 'expo-linking';
import { Stack } from "expo-router";
import { useEffect } from 'react';
import "../global.css";
import { AuthDebugConsole } from "../src/components/AuthDebugConsole";
import "../src/config/reanimated";
import { useUserSync } from "../src/hooks/useUserSync";

function AppContent() {
  // Hook pour synchroniser automatiquement l'utilisateur avec la base de données
  useUserSync();

  // Gestion des deep links pour l'authentification
  useEffect(() => {
    const handleDeepLink = (url: string) => {
      console.log('🔗 [AppContent] Deep link reçu:', url);
      // Les deep links OAuth sont automatiquement gérés par Clerk
      // Mais on peut logger pour le debug
    };

    // Écouter les deep links entrants
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleDeepLink(url);
    });

    // Vérifier s'il y a un deep link au démarrage
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink(url);
      }
    });

    return () => subscription?.remove();
  }, []);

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
