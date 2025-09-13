import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

/**
 * Page de callback pour l'authentification OAuth
 * Cette page est appelée après le retour de l'authentification Google
 */
export default function OAuthNativeCallback() {
  const router = useRouter();

  useEffect(() => {
    console.log('🔄 [OAuthCallback] Callback OAuth reçu');
    
    // Fermer automatiquement le navigateur
    const handleCallback = async () => {
      try {
        // Fermer le navigateur web automatiquement
        await WebBrowser.dismissBrowser();
        console.log('🔒 [OAuthCallback] Navigateur fermé automatiquement');
      } catch (error) {
        console.log('⚠️ [OAuthCallback] Impossible de fermer le navigateur automatiquement:', error);
      }
      
      // Attendre un moment pour s'assurer que l'authentification est traitée
      setTimeout(() => {
        console.log('🚀 [OAuthCallback] Redirection vers la page principale');
        router.replace('/');
      }, 500);
    };

    handleCallback();
  }, [router]);

  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color="#3B82F6" />
      <Text className="text-gray-600 mt-4">Finalisation de la connexion...</Text>
      <Text className="text-gray-400 text-sm mt-2">Fermeture automatique du navigateur...</Text>
    </View>
  );
}
