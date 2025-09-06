import { useSSO } from '@clerk/clerk-expo';
import AntDesign from '@expo/vector-icons/AntDesign';
import * as AuthSession from 'expo-auth-session';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { AuthDebugConsole } from '../../src/components/AuthDebugConsole';
import { AuthTestPanel } from '../../src/components/AuthTestPanel';
import { ErrorDisplay } from '../../src/components/ErrorDisplay';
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
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [authError, setAuthError] = useState<{
    title: string;
    message: string;
    details?: any;
    type: 'network' | 'database' | 'authentication' | 'unknown';
    canRetry?: boolean;
  } | null>(null)

  const onPress = useCallback(async () => {
    if (isLoading) return; // Éviter les clics multiples
    
    try {
      setIsLoading(true);
      setAuthError(null); // Clear previous errors
      console.log('🚀 [SignIn] Début du processus d\'authentification');

      // Start the authentication process by calling `startSSOFlow()`
      const { createdSessionId, setActive, signIn, signUp } = await startSSOFlow({
        strategy: 'oauth_google',
        // For web, defaults to current path
        // For native, you must pass a scheme, like AuthSession.makeRedirectUri({ scheme, path })
        // For more info, see https://docs.expo.dev/versions/latest/sdk/auth-session/#authsessionmakeredirecturioptions
        redirectUrl: AuthSession.makeRedirectUri({ 
          scheme: 'speero-driver',
          path: '/oauth-native-callback'
        }),
      })

      console.log('🔐 [SignIn] Résultat SSO:', { 
        createdSessionId: !!createdSessionId, 
        hasSetActive: !!setActive,
        hasSignIn: !!signIn,
        hasSignUp: !!signUp,
        redirectUrl: AuthSession.makeRedirectUri({ 
          scheme: 'speero-driver',
          path: '/oauth-native-callback'
        })
      });

      // If sign in was successful, set the active session
      if (createdSessionId) {
        console.log('✅ [SignIn] Session créée avec succès:', createdSessionId);
        setActive!({
          session: createdSessionId,
          navigate: async ({ session }) => {
            console.log('🎯 [SignIn] Navigation callback appelé:', { 
              sessionId: session?.id,
              hasCurrentTask: !!session?.currentTask 
            });

            if (session?.currentTask) {
              // Check for tasks and navigate to custom UI to help users resolve them
              // See https://clerk.com/docs/custom-flows/overview#session-tasks
              console.log('⚠️ [SignIn] Tâche en cours détectée:', session.currentTask);
              setAuthError({
                title: 'Action requise',
                message: 'Veuillez compléter les étapes d\'authentification requises.',
                details: session.currentTask,
                type: 'authentication',
                canRetry: true
              });
              return
            }

            // Attendre un court moment pour s'assurer que Clerk est bien initialisé
            console.log('⏳ [SignIn] Attente avant navigation...');
            setTimeout(() => {
              console.log('🚀 [SignIn] Navigation vers la page principale');
              router.replace('/');
            }, 200);
          },
        })
      } else {
        // If there is no `createdSessionId`,
        // there are missing requirements, such as MFA
        // Use the `signIn` or `signUp` returned from `startSSOFlow`
        // to handle next steps
        console.warn('⚠️ [SignIn] Pas de session créée - requis manquants');
        setAuthError({
          title: 'Authentification incomplète',
          message: 'L\'authentification n\'a pas pu être complétée. Certaines étapes supplémentaires peuvent être requises.',
          details: { signIn: !!signIn, signUp: !!signUp },
          type: 'authentication',
          canRetry: true
        });
      }
    } catch (err) {
      // See https://clerk.com/docs/custom-flows/error-handling
      // for more info on error handling
      console.error('❌ [SignIn] Erreur d\'authentification:', err);
      
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      const errorDetails = typeof err === 'object' ? err : { message: errorMessage };
      
      // Déterminer le type d'erreur
      let errorType: 'network' | 'database' | 'authentication' | 'unknown' = 'unknown';
      if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorMessage.includes('connection')) {
        errorType = 'network';
      } else if (errorMessage.includes('auth') || errorMessage.includes('clerk') || errorMessage.includes('oauth')) {
        errorType = 'authentication';
      }

      setAuthError({
        title: 'Erreur de connexion',
        message: `Impossible de se connecter avec Google: ${errorMessage}`,
        details: errorDetails,
        type: errorType,
        canRetry: true
      });
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, startSSOFlow])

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

      {/* Debug Console - visible only in development */}
      <AuthDebugConsole visible={__DEV__} />

      {/* Test Panel - visible only in development */}
      {__DEV__ && <AuthTestPanel />}

      {/* Error Display */}
      <ErrorDisplay
        visible={!!authError}
        error={authError}
        onClose={() => setAuthError(null)}
        onRetry={() => {
          setAuthError(null);
          setTimeout(() => onPress(), 100);
        }}
      />
    </View>
  )
}