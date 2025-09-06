import { useRouter } from 'expo-router';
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
    
    // Rediriger vers la page principale après un court délai
    const timeoutId = setTimeout(() => {
      console.log('🚀 [OAuthCallback] Redirection vers la page principale');
      router.replace('/');
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [router]);

  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color="#3B82F6" />
      <Text className="text-gray-600 mt-4">Finalisation de la connexion...</Text>
    </View>
  );
}
