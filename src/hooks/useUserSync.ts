/**
 * Service d'authentification pour gérer l'inscription automatique
 * des nouveaux utilisateurs en base de données
 */
import { useAuth, useUser } from '@clerk/clerk-expo';
import { useEffect, useState } from 'react';
import { useAppStore } from '../store/appStore';

/**
 * Hook qui s'assure que l'utilisateur connecté est bien enregistré en base de données
 */
export const useUserSync = () => {
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const { ensureUserInDatabase, setCurrentUser } = useAppStore();
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const syncUserToDatabase = async () => {
      if (!isSignedIn || !user) {
        console.log('🔐 Utilisateur non connecté');
        setCurrentUser(null);
        setIsSyncing(false);
        return;
      }

      // Vérifier si l'utilisateur a changé pour éviter les appels répétitifs
      const currentUser = useAppStore.getState().currentUser;
      if (currentUser?.id === user.id && !isSyncing) {
        console.log('👤 Utilisateur déjà synchronisé, ignorer');
        return;
      }

      try {
        setIsSyncing(true);
        console.log(`🔄 Synchronisation utilisateur: ${user.id}`);
        
        // Attendre que l'utilisateur soit bien créé en base
        await ensureUserInDatabase(user);
        
        console.log(`✅ Synchronisation terminée pour: ${user.id}`);

      } catch (error) {
        console.error('❌ Erreur lors de la synchronisation utilisateur:', error);
      } finally {
        setIsSyncing(false);
      }
    };

    // Exécuter immédiatement si l'utilisateur est connecté
    if (isSignedIn && user?.id) {
      syncUserToDatabase();
    }
  }, [isSignedIn, user?.id]); // Dépendances plus précises

  return {
    isSignedIn,
    user,
    isSyncing
  };
};
