/**
 * Service d'authentification pour gérer l'inscription automatique
 * des nouveaux utilisateurs en base de données
 */
import { useAuth, useUser } from '@clerk/clerk-expo';
import { useEffect } from 'react';
import { useAppStore } from '../store/appStore';

/**
 * Hook qui s'assure que l'utilisateur connecté est bien enregistré en base de données
 */
export const useUserSync = () => {
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const { ensureUserInDatabase, setCurrentUser } = useAppStore();

  useEffect(() => {
    const syncUserToDatabase = async () => {
      if (!isSignedIn || !user) {
        console.log('🔐 Utilisateur non connecté');
        setCurrentUser(null);
        return;
      }

      try {
        console.log(`🔄 Synchronisation utilisateur: ${user.id}`);
        
        // Utiliser la méthode du store pour gérer l'inscription/synchronisation
        await ensureUserInDatabase(user);

      } catch (error) {
        console.error('❌ Erreur lors de la synchronisation utilisateur:', error);
      }
    };

    // Déclencher la synchronisation après un court délai pour éviter les appels multiples
    const timeoutId = setTimeout(syncUserToDatabase, 1000);

    return () => clearTimeout(timeoutId);
  }, [isSignedIn, user?.id, ensureUserInDatabase, setCurrentUser]);

  return {
    isSignedIn,
    user
  };
};
