import { api } from "@/convex/_generated/api";
import ConvexClerkProvider from "@/src/provider/convex.provider";
import { useAuth } from "@clerk/clerk-expo";
import { useMutation } from "convex/react";
import * as Linking from 'expo-linking';
import { Stack, useRouter } from "expo-router";
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import "../global.css";
import "../src/config/reanimated";


function AppContent() {
  // Hook pour synchroniser automatiquement l'utilisateur avec la base de données
  // (garder la logique originale qui fonctionnait pour l'APK)
  const creatUser = useMutation(api.users.storeUser)
  const {isSignedIn, userId} = useAuth()
  const router = useRouter()
  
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

  // Synchroniser l'utilisateur si connecté
  useEffect(() => {
    const syncUser = async () => {
      try {
        await creatUser();
        router.replace('/(tabs)');
      } catch (error) {
        console.error('❌ Erreur lors de la synchronisation utilisateur:', error);
      }
    }
    if (isSignedIn) {
      syncUser();
    }
  }, [isSignedIn]);

  return (
    <>
      <Stack screenOptions={{
        headerShown: false
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {


  return (
    <SafeAreaProvider>
      <ConvexClerkProvider 
        
      >
        <AppContent />
      </ConvexClerkProvider>
    </SafeAreaProvider>
  );
}
