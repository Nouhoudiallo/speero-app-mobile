/**
 * Hook pour gérer l'état de l'onboarding
 */
import { useAuth } from '@clerk/clerk-expo';
import { useEffect, useState } from 'react';
import { useAppStore } from '../store/appStore';

export const useOnboarding = () => {
  const { isSignedIn } = useAuth();
  const { 
    currentUser, 
    shouldShowOnboarding, 
    checkOnboardingStatus, 
    completeOnboarding 
  } = useAppStore();

  const [isChecking, setIsChecking] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  // Vérifier le statut d'onboarding quand l'utilisateur se connecte
  useEffect(() => {
    const checkStatus = async () => {
      if (!isSignedIn || !currentUser?.id || isChecking || hasChecked) {
        return;
      }

      try {
        console.log('🔍 Vérification du statut d\'onboarding...');
        setIsChecking(true);
        await checkOnboardingStatus();
        setHasChecked(true);
      } catch (error) {
        console.error('❌ Erreur lors de la vérification de l\'onboarding:', error);
      } finally {
        setIsChecking(false);
      }
    };

    // Délai pour laisser le temps à l'utilisateur de se synchroniser
    const timeoutId = setTimeout(checkStatus, 1500);
    return () => clearTimeout(timeoutId);
  }, [isSignedIn, currentUser?.id, isChecking, hasChecked]);

  const handleCompleteOnboarding = async () => {
    if (isCompleting) return;

    try {
      console.log('✅ Finalisation de l\'onboarding...');
      setIsCompleting(true);
      await completeOnboarding();
    } catch (error) {
      console.error('❌ Erreur lors de la finalisation de l\'onboarding:', error);
    } finally {
      setIsCompleting(false);
    }
  };

  return {
    shouldShowOnboarding,
    isChecking,
    isCompleting,
    completeOnboarding: handleCompleteOnboarding,
  };
};
