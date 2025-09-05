import { useSSO } from '@clerk/clerk-expo';
import AntDesign from '@expo/vector-icons/AntDesign';
import * as AuthSession from 'expo-auth-session';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
export const useWarmUpBrowser = () => {
  useEffect(() => {
    // Preloads the browser for Android devices to reduce authentication load time
    // See: https://docs.expo.dev/guides/authentication/#improving-user-experience
    void WebBrowser.warmUpAsync()
    return () => {
      // Cleanup: closes browser when component unmounts
      void WebBrowser.coolDownAsync()
    }
  }, [])
}

// Handle any pending authentication sessions
WebBrowser.maybeCompleteAuthSession()

export default function SignInScreen() {
  useWarmUpBrowser()

  // Use the `useSSO()` hook to access the `startSSOFlow()` method
  const { startSSOFlow } = useSSO()
  const [isLoaded, setIsLoaded] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(false)

  const onPress = useCallback(async () => {
    if (isLoading) return; // Éviter les clics multiples
    
    try {
      setIsLoading(true);
      // Start the authentication process by calling `startSSOFlow()`
      const { createdSessionId, setActive, signIn, signUp } = await startSSOFlow({
        strategy: 'oauth_google',
        // For web, defaults to current path
        // For native, you must pass a scheme, like AuthSession.makeRedirectUri({ scheme, path })
        // For more info, see https://docs.expo.dev/versions/latest/sdk/auth-session/#authsessionmakeredirecturioptions
        redirectUrl: AuthSession.makeRedirectUri(),
      })

      // If sign in was successful, set the active session
      if (createdSessionId) {
        setActive!({
          session: createdSessionId,
          navigate: async ({ session }) => {
            if (session?.currentTask) {
              // Check for tasks and navigate to custom UI to help users resolve them
              // See https://clerk.com/docs/custom-flows/overview#session-tasks
              console.log(session?.currentTask)
              return
            }

            // Forcer la navigation avec replace pour éviter les problèmes de stack
            console.log('🚀 Navigation vers la page principale');
            router.replace('/')
          },
        })
      } else {
        // If there is no `createdSessionId`,
        // there are missing requirements, such as MFA
        // Use the `signIn` or `signUp` returned from `startSSOFlow`
        // to handle next steps
        console.log('⚠️ Pas de session créée, vérifier les requis');
      }
    } catch (err) {
      // See https://clerk.com/docs/custom-flows/error-handling
      // for more info on error handling
      console.error('Erreur de connexion:', JSON.stringify(err, null, 2))
    } finally {
      setIsLoading(false);
    }
  }, [isLoading])

  return (
    <View className="flex-1 items-center justify-center bg-gray-50 px-6">
      <View className="bg-white rounded-2xl p-8 shadow-lg items-center w-full max-w-sm">
        <Text className="text-gray-800 text-2xl font-bold mb-2">
          Bienvenue sur Speero
        </Text>
        <Text className="text-gray-600 text-center mb-8 leading-6">
          Connectez-vous pour signaler et voir les problèmes de circulation en temps réel
        </Text>
        
        <Pressable 
          onPress={onPress}
          disabled={isLoading}
          className={`${isLoading ? 'bg-blue-400' : 'bg-blue-600'} rounded-xl p-4 w-full flex-row items-center justify-center active:bg-blue-700`}
          style={({ pressed }) => [
            {
              opacity: pressed || isLoading ? 0.8 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }]
            }
          ]}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <AntDesign name='google' size={24} color="white" />
          )}
          <Text className='text-white font-bold text-lg ml-3'>
            {isLoading ? 'Connexion en cours...' : 'Se connecter avec Google'}
          </Text>
        </Pressable>
        
        <Text className="text-gray-500 text-sm text-center mt-6 leading-5">
          En vous connectant, vous acceptez nos conditions d'utilisation et notre politique de confidentialité
        </Text>
      </View>
    </View>
  )
}