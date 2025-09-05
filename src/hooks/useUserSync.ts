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
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const { ensureUserInDatabase, setCurrentUser, currentUser } = useAppStore();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncAttempts, setSyncAttempts] = useState(0);

  useEffect(() => {
    const syncUserToDatabase = async () => {
      // Attendre que Clerk soit complètement chargé
      if (!isLoaded) {
        console.log('🔐 [useUserSync] Clerk en cours de chargement...');
        return;
      }

      if (!isSignedIn || !user) {
        console.log('🔐 [useUserSync] Utilisateur non connecté, nettoyage du store');
        setCurrentUser(null);
        setIsSyncing(false);
        setSyncAttempts(0);
        return;
      }

      // Éviter les synchronisations multiples simultanées
      if (isSyncing) {
        console.log('🔄 [useUserSync] Synchronisation déjà en cours, ignorer');
        return;
      }

      // Limiter les tentatives de synchronisation
      if (syncAttempts >= 3) {
        console.error('❌ [useUserSync] Trop de tentatives de synchronisation, abandon');
        return;
      }

      try {
        setIsSyncing(true);
        setSyncAttempts(prev => prev + 1);
        
        console.log(`🔄 [useUserSync] Début de synchronisation (tentative ${syncAttempts + 1}): ${user.id}`);
        console.log(`📋 [useUserSync] Données utilisateur Clerk:`, {
          id: user.id,
          email: user.emailAddresses?.[0]?.emailAddress,
          firstName: user.firstName,
          lastName: user.lastName,
          hasImageUrl: !!user.imageUrl
        });
        
        // Toujours essayer d'assurer que l'utilisateur est en base
        // (la méthode ensureUserInDatabase gère déjà les cas où l'utilisateur existe)
        await ensureUserInDatabase(user);
        
        console.log(`✅ [useUserSync] Synchronisation terminée pour: ${user.id}`);
        console.log(`📊 [useUserSync] État du store après sync:`, {
          hasCurrentUser: !!currentUser,
          currentUserId: currentUser?.id,
          userEmail: currentUser?.email
        });

        // Reset les tentatives en cas de succès
        setSyncAttempts(0);

      } catch (error) {
        console.error('❌ [useUserSync] Erreur lors de la synchronisation utilisateur:', error);
        
        // En cas d'erreur réseau, on peut réessayer
        const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
        if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorMessage.includes('connection')) {
          console.log('🔄 [useUserSync] Erreur réseau détectée, tentative ultérieure possible');
        }
      } finally {
        setIsSyncing(false);
      }
    };

    // Exécuter immédiatement si l'utilisateur est connecté et Clerk est chargé
    if (isLoaded && isSignedIn && user?.id) {
      syncUserToDatabase();
    }
  }, [isLoaded, isSignedIn, user?.id]); // Dépendances précises

  // Log des changements d'état pour debug
  useEffect(() => {
    console.log(`🔍 [useUserSync] État changed:`, {
      isLoaded,
      isSignedIn,
      hasUser: !!user,
      userId: user?.id,
      isSyncing,
      syncAttempts,
      hasCurrentUser: !!currentUser
    });
  }, [isLoaded, isSignedIn, user?.id, isSyncing, syncAttempts, currentUser?.id]);

  return {
    isSignedIn,
    user,
    isSyncing,
    syncAttempts,
    isReady: isLoaded && isSignedIn && !!currentUser && !isSyncing
  };
};
