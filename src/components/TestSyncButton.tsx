import { useUser } from '@clerk/clerk-expo';
import React, { useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { SupabaseService } from '../services/supabaseService';

export const TestSyncButton: React.FC = () => {
  const { user } = useUser();
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<string>('');

  const testConnection = async () => {
    if (!user) {
      Alert.alert('Erreur', 'Vous devez être connecté pour tester la synchronisation');
      return;
    }

    setIsLoading(true);
    setResult('Test en cours...');

    try {
      // Test de connexion
      const isConnected = await SupabaseService.checkConnection();
      if (!isConnected) {
        throw new Error('Impossible de se connecter à Supabase');
      }

            // Test de synchronisation utilisateur
      await SupabaseService.syncUserToCloud(user.id);

      // Récupérer les statistiques
      const stats = await SupabaseService.getSyncStats(user.id);
      
      setResult(`✅ Connexion réussie!
📊 Statistiques:
- Signalements totaux: ${stats.totalReports}
- Signalements synchronisés: ${stats.syncedReports}
- Dernière sync: ${stats.lastSyncAt ? new Date(stats.lastSyncAt).toLocaleString('fr-FR') : 'Jamais'}
- Statut: ${stats.isOnline ? '🟢 En ligne' : '🔴 Hors ligne'}`);

      Alert.alert('Test réussi!', 'La connexion à Supabase fonctionne correctement.');
      
    } catch (error) {
      console.error('Erreur de test:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      setResult(`❌ Erreur: ${errorMessage}`);
      Alert.alert('Erreur de test', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const testFullSync = async () => {
    if (!user) {
      Alert.alert('Erreur', 'Vous devez être connecté');
      return;
    }

    setIsLoading(true);
    setResult('Synchronisation complète...');

    try {
      const success = await SupabaseService.fullSync(user.id);
      
      if (success) {
        setResult(`✅ Synchronisation complète terminée!
� Synchronisation réussie entre l'appareil et le cloud.
📊 Vos données sont maintenant à jour sur tous vos appareils.`);
        Alert.alert('Sync terminée!', 'Synchronisation complète réussie.');
      } else {
        setResult(`⚠️ Synchronisation partiellement réussie
Certaines données n'ont pas pu être synchronisées.`);
        Alert.alert('Sync partielle', 'Synchronisation partiellement réussie.');
      }
      
    } catch (error) {
      console.error('Erreur de sync:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      setResult(`❌ Erreur de sync: ${errorMessage}`);
      Alert.alert('Erreur de sync', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <View className="p-4 bg-gray-100 rounded-lg m-4">
        <Text className="text-center text-gray-600">
          Connectez-vous pour tester la synchronisation
        </Text>
      </View>
    );
  }

  return (
    <View className="p-4 bg-white rounded-lg m-4 shadow-sm">
      <Text className="text-lg font-bold mb-4 text-center">
        🔄 Test Synchronisation Supabase
      </Text>
      
      <View className="space-y-3">
        <TouchableOpacity
          onPress={testConnection}
          disabled={isLoading}
          className={`p-3 rounded-lg ${isLoading ? 'bg-gray-400' : 'bg-blue-500'}`}
        >
          <Text className="text-white text-center font-medium">
            {isLoading ? '⏳ Test en cours...' : '🔍 Tester la connexion'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={testFullSync}
          disabled={isLoading}
          className={`p-3 rounded-lg ${isLoading ? 'bg-gray-400' : 'bg-green-500'}`}
        >
          <Text className="text-white text-center font-medium">
            {isLoading ? '⏳ Sync en cours...' : '🔄 Synchronisation complète'}
          </Text>
        </TouchableOpacity>
      </View>

      {result && (
        <View className="mt-4 p-3 bg-gray-50 rounded-lg">
          <Text className="text-sm font-mono">
            {result}
          </Text>
        </View>
      )}

      <View className="mt-4 p-3 bg-blue-50 rounded-lg">
        <Text className="text-xs text-blue-600">
          💡 Ce composant de test sera retiré en production. Il sert à vérifier que la synchronisation avec Supabase fonctionne correctement.
        </Text>
      </View>
    </View>
  );
};

export default TestSyncButton;
