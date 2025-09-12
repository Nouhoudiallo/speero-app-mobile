/**
 * Hook centralisé pour l'initialisation de l'application
 * S'active SEULEMENT après l'authentification réussie
 */
import { useAuth, useUser } from '@clerk/clerk-expo';
import { useEffect, useState } from 'react';
import { useAppStore } from '../store/appStore';
import { useNetworkSync } from './useNetworkSync';

export const useAppInitialization = () => {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const { 
    currentUser,
    fetchReports,
    fetchUserStats,
    processPendingActions,
    isInitialized,
    setInitialized
  } = useAppStore();
  
  const [isInitializing, setIsInitializing] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  // Utiliser le hook de synchronisation réseau
  useNetworkSync();

  useEffect(() => {
    const initializeApp = async () => {
      // CONDITION CRITIQUE: S'activer SEULEMENT si l'utilisateur est authentifié ET synchronisé
      if (!isLoaded || !isSignedIn || !user || !currentUser || isInitialized || isInitializing) {
        return;
      }

      setIsInitializing(true);
      setInitError(null);

      try {
        console.log('🚀 [AppInit] Début du chargement des données...');

        // Charger les données en parallèle (non bloquant)
        console.log('📊 [AppInit] Chargement des données utilisateur...');
        
        // Lancer tout en parallèle pour gagner du temps
        const initPromises = [
          fetchReports().catch(err => {
            console.warn('⚠️ Erreur chargement reports (non bloquant):', err);
            return []; // Fallback
          }),
          fetchUserStats().catch(err => {
            console.warn('⚠️ Erreur chargement stats (non bloquant):', err);
            return null; // Fallback
          }),
          processPendingActions().catch(err => {
            console.warn('⚠️ Erreur traitement actions (non bloquant):', err);
          })
        ];

        // Attendre toutes les opérations avec timeout réduit
        await Promise.race([
          Promise.allSettled(initPromises),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout initialisation')), 5000)
          )
        ]);

        // Marquer comme initialisé
        setInitialized(true);
        console.log('✅ [AppInit] Chargement des données terminé');

      } catch (error) {
        console.error('❌ [AppInit] Erreur lors du chargement:', error);
        setInitError(error instanceof Error ? error.message : 'Erreur de chargement');
        
        // Même en cas d'erreur, marquer comme initialisé pour éviter les boucles
        setInitialized(true);
      } finally {
        setIsInitializing(false);
      }
    };

    initializeApp();
  }, [
    isLoaded, 
    isSignedIn, 
    user?.id, 
    currentUser?.id, // Attendre que l'utilisateur soit synchronisé
    isInitialized, 
    isInitializing,
    fetchReports,
    fetchUserStats,
    processPendingActions,
    setInitialized
  ]);

  return {
    isInitializing,
    isReady: isLoaded && isSignedIn && !!currentUser && isInitialized,
    initError,
    clearError: () => setInitError(null)
  };
};
