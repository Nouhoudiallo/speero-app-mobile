import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { useAppStore } from '../store/appStore';
import { useUserSync } from '../hooks/useUserSync';

/**
 * Composant de test pour l'authentification
 * À utiliser uniquement en développement pour tester le flow d'authentification
 */
export const AuthTestPanel: React.FC = () => {
  const { isSignedIn, isLoaded, signOut } = useAuth();
  const { user } = useUser();
  const { currentUser, ensureUserInDatabase } = useAppStore();
  const { isSyncing, syncAttempts, isReady } = useUserSync();
  const [testResults, setTestResults] = useState<string[]>([]);

  const addTestResult = (result: string) => {
    setTestResults(prev => [...prev.slice(-9), `${new Date().toLocaleTimeString()}: ${result}`]);
  };

  const testDatabaseConnection = async () => {
    try {
      addTestResult('🔍 Test de connexion à la base de données...');
      const { CloudUserService } = await import('../services/cloudUserService');
      
      if (user?.id) {
        const userProfile = await CloudUserService.getUserProfile(user.id);
        if (userProfile) {
          addTestResult(`✅ Utilisateur trouvé en DB: ${userProfile.email}`);
        } else {
          addTestResult('❌ Utilisateur non trouvé en DB');
        }
      } else {
        addTestResult('❌ Aucun utilisateur Clerk disponible');
      }
    } catch (error) {
      addTestResult(`❌ Erreur DB: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  };

  const testUserCreation = async () => {
    if (!user) {
      addTestResult('❌ Aucun utilisateur Clerk pour le test');
      return;
    }

    try {
      addTestResult('🛠️ Test de création/sync utilisateur...');
      await ensureUserInDatabase(user);
      addTestResult('✅ Test de création terminé');
    } catch (error) {
      addTestResult(`❌ Erreur création: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  };

  const testSignOut = async () => {
    try {
      addTestResult('🚪 Test de déconnexion...');
      await signOut();
      addTestResult('✅ Déconnexion réussie');
    } catch (error) {
      addTestResult(`❌ Erreur déconnexion: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  };

  const showDebugInfo = () => {
    const debugInfo = {
      'Clerk isLoaded': isLoaded,
      'Clerk isSignedIn': isSignedIn,
      'User ID': user?.id || 'N/A',
      'User Email': user?.emailAddresses?.[0]?.emailAddress || 'N/A',
      'Store User ID': currentUser?.id || 'N/A',
      'Store User Email': currentUser?.email || 'N/A',
      'Is Syncing': isSyncing,
      'Sync Attempts': syncAttempts,
      'Is Ready': isReady
    };

    const debugText = Object.entries(debugInfo)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');

    Alert.alert('Debug Info', debugText);
  };

  if (!__DEV__) return null;

  return (
    <View className="absolute top-16 left-4 right-4 bg-gray-900 rounded-lg p-4 z-50">
      <Text className="text-white font-bold text-lg mb-3">🔧 Auth Test Panel</Text>
      
      <View className="mb-3">
        <Text className="text-white text-sm">
          Status: {isSignedIn ? '✅ Connected' : '❌ Not Connected'} | 
          Sync: {isSyncing ? '🔄' : '✅'} | 
          Ready: {isReady ? '✅' : '❌'}
        </Text>
      </View>

      <View className="flex-row flex-wrap gap-2 mb-3">
        <TouchableOpacity
          onPress={testDatabaseConnection}
          className="bg-blue-600 px-3 py-2 rounded"
        >
          <Text className="text-white text-xs">Test DB</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={testUserCreation}
          className="bg-green-600 px-3 py-2 rounded"
        >
          <Text className="text-white text-xs">Test Create</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={showDebugInfo}
          className="bg-purple-600 px-3 py-2 rounded"
        >
          <Text className="text-white text-xs">Debug Info</Text>
        </TouchableOpacity>
        
        {isSignedIn && (
          <TouchableOpacity
            onPress={testSignOut}
            className="bg-red-600 px-3 py-2 rounded"
          >
            <Text className="text-white text-xs">Sign Out</Text>
          </TouchableOpacity>
        )}
      </View>

      {testResults.length > 0 && (
        <View className="bg-gray-800 rounded p-2 max-h-24">
          <Text className="text-yellow-400 text-xs font-bold mb-1">Test Results:</Text>
          <ScrollView nestedScrollEnabled={true}>
            {testResults.map((result, index) => (
              <Text key={index} className="text-gray-300 text-xs">
                {result}
              </Text>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
};