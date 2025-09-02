import { useUser } from '@clerk/clerk-expo';
import { useEffect, useState } from 'react';
import type { User } from '../db/database';
import { UserService } from '../services/userServiceNew';

export function useUserSync() {
  const { user: clerkUser, isLoaded } = useUser();
  const [dbUser, setDbUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const syncUser = async () => {
      if (!isLoaded) return;

      if (clerkUser) {
        try {
          setIsLoading(true);
          const user = await UserService.createOrUpdateUser(clerkUser);
          setDbUser(user);
          setError(null);
        } catch (err) {
          console.error('Error syncing user:', err);
          setError(err instanceof Error ? err.message : 'Erreur lors de la synchronisation');
        } finally {
          setIsLoading(false);
        }
      } else {
        setDbUser(null);
        setIsLoading(false);
      }
    };

    syncUser();
  }, [clerkUser, isLoaded]);

  const updateProfile = async (profileData: Partial<User>) => {
    if (!clerkUser) return null;

    try {
      setIsLoading(true);
      const updatedUser = await UserService.updateUserProfile(clerkUser.id, profileData);
      setDbUser(updatedUser);
      return updatedUser;
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    user: dbUser,
    isLoading,
    error,
    updateProfile,
    isAuthenticated: !!clerkUser,
  };
}

export function useUserStats() {
  const { user } = useUserSync();
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) {
        setStats(null);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const userStats = await UserService.getUserStats(user.id);
        setStats(userStats);
        setError(null);
      } catch (err) {
        console.error('Error fetching user stats:', err);
        setError(err instanceof Error ? err.message : 'Erreur lors du chargement des statistiques');
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  const refetch = async () => {
    if (user) {
      try {
        setIsLoading(true);
        const userStats = await UserService.getUserStats(user.id);
        setStats(userStats);
        setError(null);
      } catch (err) {
        console.error('Error refetching user stats:', err);
        setError(err instanceof Error ? err.message : 'Erreur lors du rechargement des statistiques');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return {
    stats,
    isLoading,
    error,
    refetch,
  };
}

export function useLeaderboard(limit: number = 10) {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setIsLoading(true);
        const data = await UserService.getLeaderboard(limit);
        setLeaderboard(data);
        setError(null);
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        setError(err instanceof Error ? err.message : 'Erreur lors du chargement du classement');
      } finally {
        setIsLoading(false);
      }
    };

    fetchLeaderboard();
  }, [limit]);

  return {
    leaderboard,
    isLoading,
    error,
  };
}
