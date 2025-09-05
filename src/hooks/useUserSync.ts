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

      // Vérifier si l'utilisateur a changé pour éviter les appels répétitifs
      const currentUser = useAppStore.getState().currentUser;
      if (currentUser?.id === user.id) {
        console.log('👤 Utilisateur déjà synchronisé, ignorer');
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

    // Exécuter immédiatement si l'utilisateur est connecté
    if (isSignedIn && user?.id) {
      syncUserToDatabase();
    }
  }, [isSignedIn, user?.id]); // Dépendances plus précises

  return {
    isSignedIn,
    user
  };
};
