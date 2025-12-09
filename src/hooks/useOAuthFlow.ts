import { useSSO } from '@clerk/clerk-expo';
import * as AuthSession from 'expo-auth-session';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useState } from 'react';
import Logger from '../utils/logger';

export interface OAuthError {
  title: string;
  message: string;
  details?: any;
  type: 'network' | 'database' | 'authentication' | 'unknown';
  canRetry?: boolean;
}

export const useOAuthFlow = () => {
  const { startSSOFlow } = useSSO();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<OAuthError | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const startGoogleAuth = useCallback(async () => {
    if (isLoading) return;
    
    try {
      setIsLoading(true);
      setError(null);
      Logger.debug('🚀 [OAuthFlow] Début du processus d\'authentification Google');

      // Configure redirect URL
      const redirectUrl = AuthSession.makeRedirectUri({ 
        scheme: 'speero-driver',
        path: '/oauth-native-callback'
      });

      Logger.debug('🔗 [OAuthFlow] URL de redirection:', redirectUrl);

      // Configure WebBrowser for optimal OAuth experience
      const browserOptions: WebBrowser.WebBrowserOpenOptions = {
        showTitle: false,
        enableBarCollapsing: false,
        createTask: false,
        // Additional options for better UX
        showInRecents: false,
      };

      // Start OAuth flow
      const result = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl,
      });

      Logger.debug('🔐 [OAuthFlow] Résultat SSO:', { 
        createdSessionId: !!result.createdSessionId, 
        hasSetActive: !!result.setActive,
        hasSignIn: !!result.signIn,
        hasSignUp: !!result.signUp,
        redirectUrl
      });

      // Handle successful authentication
      if (result.createdSessionId && result.setActive) {
        Logger.debug('✅ [OAuthFlow] Session créée avec succès:', result.createdSessionId);
        
        // Set the active session
        await result.setActive({
          session: result.createdSessionId,
        });
        
        // Ensure browser is closed
        try {
          await WebBrowser.dismissBrowser();
          Logger.debug('🔒 [OAuthFlow] Navigateur fermé automatiquement');
        } catch (dismissError) {
          Logger.debug('⚠️ [OAuthFlow] Navigateur déjà fermé ou erreur:', dismissError);
        }
        
        // Navigate to main page
        Logger.debug('🚀 [OAuthFlow] Navigation vers la page principale');
        router.replace('/');
        
        return { success: true };
      } else {
        // Handle incomplete authentication
        Logger.warn('⚠️ [OAuthFlow] Authentification incomplète');
        setError({
          title: 'Authentification incomplète',
          message: 'L\'authentification n\'a pas pu être complétée. Certaines étapes supplémentaires peuvent être requises.',
          details: { 
            hasSignIn: !!result.signIn, 
            hasSignUp: !!result.signUp,
            hasSession: !!result.createdSessionId 
          },
          type: 'authentication',
          canRetry: true
        });
        return { success: false };
      }
    } catch (err: any) {
      Logger.error('❌ [OAuthFlow] Erreur d\'authentification:', err);
      
      // Ensure browser is closed even on error
      try {
        await WebBrowser.dismissBrowser();
      } catch (dismissError) {
        Logger.debug('⚠️ [OAuthFlow] Impossible de fermer le navigateur:', dismissError);
      }
      
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      
      // Determine error type
      let errorType: 'network' | 'database' | 'authentication' | 'unknown' = 'unknown';
      if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorMessage.includes('connection')) {
        errorType = 'network';
      } else if (errorMessage.includes('auth') || errorMessage.includes('clerk') || errorMessage.includes('oauth')) {
        errorType = 'authentication';
      }

      // Handle user cancellation gracefully
      if (errorMessage.includes('cancelled') || errorMessage.includes('canceled') || errorMessage.includes('dismissed')) {
        Logger.debug('📱 [OAuthFlow] Authentification annulée par l\'utilisateur');
        return { success: false, cancelled: true };
      }

      setError({
        title: 'Erreur de connexion',
        message: `Impossible de se connecter avec Google: ${errorMessage}`,
        details: err,
        type: errorType,
        canRetry: true
      });
      
      return { success: false };
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, startSSOFlow]);

  return {
    startGoogleAuth,
    isLoading,
    error,
    clearError,
  };
};
