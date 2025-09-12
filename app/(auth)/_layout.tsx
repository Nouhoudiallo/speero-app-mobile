import { useAuth } from '@clerk/clerk-expo';
import { Redirect, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useUserSync } from '../../src/hooks/useUserSync';

export default function AuthLayout() {
  const { isSignedIn, isLoaded } = useAuth();
  const { isReady, isSyncing } = useUserSync();
  const [shouldRedirect, setShouldRedirect] = useState(false);

  useEffect(() => {
    console.log('🔍 [AuthLayout] État changed:', {
      isLoaded,
      isSignedIn,
      isReady,
      isSyncing,
      shouldRedirect
    });

    // Attendre que Clerk soit complètement chargé et que l'utilisateur soit synchronisé
    if (isLoaded && isSignedIn && isReady && !isSyncing) {
      console.log('✅ [AuthLayout] Conditions remplies pour redirection');
      // Délai pour s'assurer que tout est bien initialisé dans l'APK
      const timeoutId = setTimeout(() => {
        console.log('🚀 [AuthLayout] Déclenchement de la redirection');
        setShouldRedirect(true);
      }, 300); // Délai réduit mais toujours présent pour l'APK

      return () => clearTimeout(timeoutId);
    } else {
      setShouldRedirect(false);
    }
  }, [isLoaded, isSignedIn, isReady, isSyncing]);

  // Attendre que Clerk soit chargé
  if (!isLoaded) {
    console.log('⏳ [AuthLayout] Chargement de Clerk...');
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-600 mt-4">Initialisation...</Text>
      </View>
    );
  }

  // Afficher un loader optimisé pendant la synchronisation de l'utilisateur
  if (isSignedIn && isSyncing) {
    console.log('🔄 [AuthLayout] Synchronisation en cours...');
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-600 mt-4">Synchronisation du profil...</Text>
        <Text className="text-gray-400 text-sm mt-2 text-center px-6">
          Configuration de votre compte...
        </Text>
      </View>
    );
  }

  // Rediriger vers les tabs si tout est prêt
  if (shouldRedirect) {
    console.log('🚀 [AuthLayout] Redirection vers les tabs');
    return <Redirect href="/(tabs)" />;
  }

  // Afficher les pages d'authentification si pas connecté
  if (!isSignedIn) {
    console.log('🔐 [AuthLayout] Affichage de la page de connexion');
    return (
      <Stack>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack>
    );
  }

  // État intermédiaire : l'utilisateur est connecté mais pas encore synchronisé
  console.log('⏳ [AuthLayout] Attente de la synchronisation...');
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color="#3B82F6" />
      <Text className="text-gray-600 mt-4">Finalisation...</Text>
    </View>
  );
}