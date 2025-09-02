import { useEffect, useState } from 'react';
import { initializeDatabase } from '../db/database';

export function useDatabaseInit() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initDB = async () => {
      try {
        setIsInitializing(true);
        await initializeDatabase();
        setIsInitialized(true);
        setError(null);
      } catch (err) {
        console.error('Database initialization failed:', err);
        setError(err instanceof Error ? err.message : 'Erreur lors de l\'initialisation de la base de données');
      } finally {
        setIsInitializing(false);
      }
    };

    if (!isInitialized && !isInitializing) {
      initDB();
    }
  }, [isInitialized, isInitializing]);

  return {
    isInitialized,
    isInitializing,
    error,
  };
}
