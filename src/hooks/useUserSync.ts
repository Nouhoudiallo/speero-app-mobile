import { useUser } from '@clerk/clerk-expo';
import { useEffect, useState } from 'react';
import { initializeDatabase } from '../db/client';
import type { User } from '../db/schema';
import { UserService } from '../services/userService';

export interface UserStats {
  user: User;
  currentLevel: any;
  nextLevel: any;
  badges: any[];
  recentActions: any[];
  pointsToNextLevel: number;
}

export const useUserSync = () => {
  const { user: clerkUser, isSignedIn, isLoaded } = useUser();
  const [dbUser, setDbUser] = useState<User | null>(null);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDbInitialized, setIsDbInitialized] = useState(false);

  // Initialiser la base de données au premier chargement
  useEffect(() => {
    const initDb = async () => {
      try {
        await initializeDatabase();
        setIsDbInitialized(true);
      } catch (err) {
        console.error('Failed to initialize database:', err);
        setError('Erreur d\'initialisation de la base de données');
      }
    };

    initDb();
  }, []);

  // Synchroniser l'utilisateur Clerk avec la base de données
  useEffect(() => {
    const syncUser = async () => {
      if (!isLoaded || !isDbInitialized) return;
      
      setIsLoading(true);
      setError(null);

      try {
        if (isSignedIn && clerkUser) {
          // Créer ou mettre à jour l'utilisateur dans la base de données
          const user = await UserService.createOrUpdateUser(clerkUser);
          setDbUser(user);

          // Obtenir les statistiques de l'utilisateur
          const stats = await UserService.getUserStats(user.id);
          setUserStats(stats);
        } else {
          setDbUser(null);
          setUserStats(null);
        }
      } catch (err) {
        console.error('Error syncing user:', err);
        setError('Erreur de synchronisation utilisateur');
      } finally {
        setIsLoading(false);
      }
    };

    syncUser();
  }, [clerkUser, isSignedIn, isLoaded, isDbInitialized]);

  // Fonction pour rafraîchir les données utilisateur
  const refreshUserData = async () => {
    if (!dbUser) return;

    try {
      const stats = await UserService.getUserStats(dbUser.id);
      setUserStats(stats);
      if (stats?.user) {
        setDbUser(stats.user);
      }
    } catch (err) {
      console.error('Error refreshing user data:', err);
      setError('Erreur lors du rafraîchissement des données');
    }
  };

  // Fonction pour mettre à jour le profil
  const updateProfile = async (profileData: Partial<User>) => {
    if (!dbUser) return null;

    try {
      const updatedUser = await UserService.updateUserProfile(dbUser.id, profileData);
      if (updatedUser) {
        setDbUser(updatedUser);
        await refreshUserData();
      }
      return updatedUser;
    } catch (err) {
      console.error('Error updating profile:', err);
      setError('Erreur lors de la mise à jour du profil');
      return null;
    }
  };

  // Fonction pour ajouter des points manuellement
  const addPoints = async (action: string, points: number, description?: string) => {
    if (!dbUser) return;

    try {
      await UserService.addPoints(dbUser.id, action, points, description);
      await refreshUserData();
    } catch (err) {
      console.error('Error adding points:', err);
      setError('Erreur lors de l\'ajout des points');
    }
  };

  return {
    clerkUser,
    dbUser,
    userStats,
    isLoading,
    isSignedIn,
    error,
    isDbInitialized,
    refreshUserData,
    updateProfile,
    addPoints,
  };
};
