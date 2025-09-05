import { useAuth } from "@clerk/clerk-expo";
import { Redirect, Slot } from "expo-router";
import { useEffect, useState } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { useUserSync } from "../../src/hooks/useUserSync";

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
      const timeoutId = setTimeout(() => {
        console.log('🚀 [AuthLayout] Déclenchement de la redirection');
        setShouldRedirect(true);
      }, 200); // Court délai pour s'assurer que tout est bien initialisé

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

  // Afficher un loader pendant la synchronisation de l'utilisateur
  if (isSignedIn && isSyncing) {
    console.log('🔄 [AuthLayout] Synchronisation en cours...');
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-600 mt-4">Synchronisation de votre profil...</Text>
      </View>
    );
  }

  if (shouldRedirect) {
    console.log('🚀 [AuthLayout] Redirection vers la page principale');
    return <Redirect href={"/"} />;
  }

  console.log('📱 [AuthLayout] Affichage de l\'interface d\'authentification');
  return <Slot/>;
}