/**
 * Hook pour gérer l'état de l'onboarding
 */
import { api } from '@/convex/_generated/api';
import { useAuth } from '@clerk/clerk-expo';
import { useMutation, useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

export const useOnboarding = () => {
  const { isSignedIn } = useAuth();
  const currentUser = useQuery(api.users.currentUser)
  const updateOnboardingStatus = useMutation(api.users.updateOnboardingStatus);

  const [isChecking, setIsChecking] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);
  const router = useRouter()
  if(currentUser === null ||currentUser === undefined){
    router.push("/sign-in")
    return
  }
 const checkOnboardingStatus = () => {
    if(currentUser === null){
      return
    }

    return currentUser.has_completed_onboarding
  }
  
    const status = checkOnboardingStatus()


 

  // Vérifier le statut d'onboarding quand l'utilisateur se connecte
  useEffect(() => {
    const checkStatus = async () => {
      if (!isSignedIn || !currentUser?._id || isChecking || hasChecked) {
        return;
      }

      try {
        console.log('🔍 Vérification du statut d\'onboarding...');
        setIsChecking(true);
        checkOnboardingStatus();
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
  }, [isSignedIn, currentUser?._id, isChecking, hasChecked]);

  const handleCompleteOnboarding = async () => {
    if (isCompleting) return;
    try {
      console.log('✅ Finalisation de l\'onboarding...');
      setIsCompleting(true);
      if(status === false){
      await updateOnboardingStatus({
        hasCompletedOnboarding: status
      });
    }
    } catch (error) {
      console.error('❌ Erreur lors de la finalisation de l\'onboarding:', error);
    } finally {
      setIsCompleting(false);
    }
  };

  return {
    isChecking,
    handleCompleteOnboarding,
    shouldShowOnboarding: status
  };
};
