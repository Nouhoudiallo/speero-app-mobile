import { useAuth, useUser } from '@clerk/clerk-expo';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useAppStore } from '../store/appStore';
import Logger from '../utils/logger';

interface DebugLog {
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  details?: any;
}

/**
 * Composant de débogage pour l'authentification
 * Affiche en temps réel ce qui se passe pendant le processus d'authentification
 */
export const AuthDebugConsole: React.FC<{ visible?: boolean }> = ({ visible = false }) => {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const { currentUser } = useAppStore();
  const [logs, setLogs] = useState<DebugLog[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  const addLog = (type: DebugLog['type'], message: string, details?: any) => {
    const newLog: DebugLog = {
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
      details
    };
    setLogs(prev => [...prev.slice(-19), newLog]); // Garde seulement les 20 derniers logs
    Logger.debug(`[AuthDebug] ${type.toUpperCase()}: ${message}`, details || '');
  };

  // Surveiller les changements d'état d'authentification
  useEffect(() => {
    if (!isLoaded) {
      addLog('info', 'Clerk en cours de chargement...');
      return;
    }

    if (isSignedIn && user) {
      addLog('success', `Utilisateur connecté: ${user.id}`, {
        email: user.emailAddresses?.[0]?.emailAddress,
        firstName: user.firstName,
        lastName: user.lastName
      });
    } else {
      addLog('info', 'Utilisateur non connecté');
    }
  }, [isSignedIn, isLoaded, user?.id]);

  // Surveiller les changements dans le store
  useEffect(() => {
    if (currentUser) {
      addLog('success', `Utilisateur synchronisé dans le store: ${currentUser.id}`, {
        email: currentUser.email,
        stats: currentUser.stats
      });
    } else if (isSignedIn) {
      addLog('warning', 'Utilisateur connecté mais absent du store');
    }
  }, [currentUser?.id, isSignedIn]);

  const clearLogs = () => setLogs([]);

  const testUserCreation = async () => {
    if (!user) {
      addLog('error', 'Aucun utilisateur Clerk disponible pour le test');
      return;
    }

    try {
      addLog('info', 'Test de création utilisateur en cours...');
      const { ensureUserInDatabase } = useAppStore.getState();
      await ensureUserInDatabase(user);
      addLog('success', 'Test de création utilisateur terminé');
    } catch (error) {
      addLog('error', 'Échec du test de création utilisateur', error);
    }
  };

  if (!visible && !__DEV__) return null;

  const getLogColor = (type: DebugLog['type']) => {
    switch (type) {
      case 'success': return 'text-green-600';
      case 'warning': return 'text-yellow-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <View className="absolute bottom-20 left-4 right-4 bg-black/90 rounded-lg p-3 z-50">
      <TouchableOpacity 
        onPress={() => setIsExpanded(!isExpanded)}
        className="flex-row items-center justify-between mb-2"
      >
        <Text className="text-white font-bold text-sm">
          🔍 Debug Console ({logs.length})
        </Text>
        <Text className="text-white text-xs">
          {isExpanded ? '▼' : '▲'}
        </Text>
      </TouchableOpacity>

      {isExpanded && (
        <>
          <View className="bg-gray-900 rounded p-2 mb-2 max-h-32">
            <ScrollView nestedScrollEnabled={true}>
              {logs.map((log, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => {
                    if (log.details) {
                      Alert.alert(
                        `${log.type.toUpperCase()}: ${log.message}`,
                        JSON.stringify(log.details, null, 2)
                      );
                    }
                  }}
                >
                  <Text className={`text-xs ${getLogColor(log.type)} mb-1`}>
                    {log.timestamp} - {log.message}
                    {log.details && ' (tap for details)'}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View className="flex-row space-x-2">
            <TouchableOpacity 
              onPress={clearLogs}
              className="bg-gray-700 px-3 py-1 rounded flex-1"
            >
              <Text className="text-white text-xs text-center">Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={testUserCreation}
              className="bg-blue-600 px-3 py-1 rounded flex-1"
            >
              <Text className="text-white text-xs text-center">Test User</Text>
            </TouchableOpacity>
          </View>

          <View className="mt-2 pt-2 border-t border-gray-700">
            <Text className="text-white text-xs">
              Auth: {isLoaded ? (isSignedIn ? '✅' : '❌') : '⏳'} | 
              User: {user?.id ? '✅' : '❌'} | 
              Store: {currentUser?.id ? '✅' : '❌'}
            </Text>
          </View>
        </>
      )}
    </View>
  );
};