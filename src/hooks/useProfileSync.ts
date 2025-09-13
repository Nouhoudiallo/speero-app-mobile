import { useUser } from '@clerk/clerk-expo';
import { useCallback, useEffect, useRef } from 'react';
import { CloudUserService } from '../services/cloudUserService';
import { useUserProfile } from './useAppStore';

/**
 * Hook pour gérer la synchronisation automatique du profil utilisateur
 * entre Clerk, Supabase et le store local
 */
export const useProfileSync = () => {
  const { user: clerkUser, isLoaded, isSignedIn } = useUser();
  const { user: appUser, actions } = useUserProfile();
  const syncInProgressRef = useRef(false);
  const lastSyncRef = useRef<number>(0);
  const SYNC_DEBOUNCE_MS = 2000; // 2 secondes de débounce

  // Fonction de synchronisation réutilisable - STABLE et OPTIMISÉE
  const syncProfile = useCallback(async (forceReload = false) => {
    if (!clerkUser || !isSignedIn || syncInProgressRef.current) {
      return null;
    }

    // Débounce pour éviter les synchronisations trop fréquentes
    const now = Date.now();
    if (!forceReload && (now - lastSyncRef.current) < SYNC_DEBOUNCE_MS) {
      console.log('⏳ [ProfileSync] Synchronisation ignorée (débounce)');
      return null;
    }

    try {
      syncInProgressRef.current = true;
      lastSyncRef.current = now;
      console.log('🔄 [ProfileSync] Synchronisation du profil...');

      // Recharger les données Clerk si demandé
      if (forceReload) {
        await clerkUser.reload();
        console.log('✅ [ProfileSync] Données Clerk rechargées');
      }

      // Récupérer les données depuis Supabase
      console.log('🔄 [ProfileSync] Récupération depuis Supabase...');
      const supabaseUser = await CloudUserService.getUserProfile(clerkUser.id);
      
      // Prioriser les données Supabase, fallback vers Clerk
      const updatedUserData = {
        id: clerkUser.id,
        email: supabaseUser?.email || clerkUser.primaryEmailAddress?.emailAddress || '',
        first_name: supabaseUser?.first_name || clerkUser.firstName || undefined,
        last_name: supabaseUser?.last_name || clerkUser.lastName || undefined,
        username: supabaseUser?.username || clerkUser.username || undefined,
        image_url: supabaseUser?.image_url || clerkUser.imageUrl || undefined,
        stats: appUser?.stats || {
          totalReports: 0,
          totalConfirmations: 0,
          recentReports: 0,
          rank: 0,
          level: 1,
          badges: [],
        },
      };

      // Ne mettre à jour que si nécessaire
      const needsUpdate = 
        !appUser ||
        appUser.id !== updatedUserData.id ||
        appUser.email !== updatedUserData.email ||
        appUser.first_name !== updatedUserData.first_name ||
        appUser.last_name !== updatedUserData.last_name ||
        appUser.username !== updatedUserData.username ||
        appUser.image_url !== updatedUserData.image_url;

      console.log('🔍 [ProfileSync] Comparaison des données:', {
        needsUpdate,
        supabaseUser: supabaseUser ? {
          first_name: supabaseUser.first_name,
          last_name: supabaseUser.last_name,
          username: supabaseUser.username,
        } : null,
        appUser: appUser ? {
          first_name: appUser.first_name,
          last_name: appUser.last_name,
          username: appUser.username,
        } : null,
        clerk: {
          first_name: clerkUser.firstName,
          last_name: clerkUser.lastName,
          username: clerkUser.username,
        }
      });

      if (needsUpdate) {
        actions.setUser(updatedUserData);
        console.log('✅ [ProfileSync] Store mis à jour avec:', {
          first_name: updatedUserData.first_name,
          last_name: updatedUserData.last_name,
          username: updatedUserData.username
        });
      } else {
        console.log('ℹ️ [ProfileSync] Aucune mise à jour nécessaire');
      }

      return updatedUserData;
    } catch (error) {
      console.error('❌ [ProfileSync] Erreur de synchronisation:', error);
      return null;
    } finally {
      syncInProgressRef.current = false;
    }
  }, [clerkUser?.id, clerkUser?.primaryEmailAddress?.emailAddress, clerkUser?.firstName, clerkUser?.lastName, clerkUser?.username, clerkUser?.imageUrl, isSignedIn, actions.setUser]);

  // Synchronisation automatique initiale - OPTIMISÉE
  useEffect(() => {
    if (isLoaded && clerkUser && isSignedIn && !appUser?.id) {
      console.log('🔄 [ProfileSync] Synchronisation initiale nécessaire');
      syncProfile(false);
    }
  }, [isLoaded, clerkUser?.id, isSignedIn, appUser?.id, syncProfile]);

  return {
    syncProfile,
    isLoaded,
    isSignedIn,
    clerkUser,
    appUser,
  };
};

/**
 * Hook spécialisé pour la synchronisation lors du focus de page
 */
export const useProfileFocusSync = () => {
  const { syncProfile, ...rest } = useProfileSync();
  const lastFocusSyncRef = useRef<number>(0);
  const FOCUS_SYNC_COOLDOWN_MS = 1000; // 1 seconde de cooldown pour permettre la mise à jour après édition

  // Fonction stable pour éviter les re-renders avec cooldown réduit
  const syncOnFocus = useCallback(async () => {
    const now = Date.now();
    if ((now - lastFocusSyncRef.current) < FOCUS_SYNC_COOLDOWN_MS) {
      console.log('⏳ [ProfileFocusSync] Focus sync ignoré (cooldown 1s)');
      return null;
    }
    
    lastFocusSyncRef.current = now;
    console.log('🔄 [ProfileFocusSync] Synchronisation en cours...');
    return await syncProfile(true); // Force le rechargement Clerk
  }, [syncProfile]);

  // Fonction pour forcer une synchronisation immédiate (ignore les cooldowns)
  const forceSyncNow = useCallback(async () => {
    console.log('🚀 [ProfileFocusSync] Synchronisation forcée immédiate');
    lastFocusSyncRef.current = 0; // Reset du cooldown
    return await syncProfile(true);
  }, [syncProfile]);

  return {
    syncOnFocus,
    forceSyncNow,
    syncProfile,
    ...rest,
  };
};
