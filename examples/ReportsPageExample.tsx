// Exemple d'utilisation du store Zustand dans les pages

import React from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { useReports, useSync } from '../src/hooks/useAppStore';

export default function ExampleReportsPage() {
  const { reports, isLoading, isRefreshing, actions } = useReports();
  const { isOnline, hasPendingActions } = useSync();

  const handleCreateReport = async () => {
    // Création optimiste - s'affiche immédiatement
    await actions.addReport({
      type: 'traffic_jam',
      description: 'Embouteillage important',
      latitude: 48.8566,
      longitude: 2.3522,
      address: 'Paris, France',
      userId: 'user123',
      status: 'active',
      confirmations: 0,
    });
  };

  const handleConfirmReport = async (reportId: string) => {
    // Confirmation optimiste
    await actions.confirmReport(reportId);
  };

  return (
    <View className="flex-1">
      {/* Indicateur de statut */}
      <View className="bg-gray-100 p-2">
        <Text>
          {isOnline ? '🟢 En ligne' : '🔴 Hors ligne'} 
          {hasPendingActions && ' - Sync en attente'}
        </Text>
      </View>

      {/* Bouton de création */}
      <TouchableOpacity 
        onPress={handleCreateReport}
        className="bg-blue-500 p-4 m-4 rounded-lg"
      >
        <Text className="text-white text-center">Créer un signalement</Text>
      </TouchableOpacity>

      {/* Liste des rapports */}
      <FlatList
        data={reports}
        onRefresh={actions.refresh}
        refreshing={isRefreshing}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View className="p-4 border-b border-gray-200">
            <Text className="font-bold">{item.type}</Text>
            <Text>{item.description}</Text>
            <Text className="text-gray-500">
              Confirmations: {item.confirmations}
              {item.isLocal && ' (Local)'}
            </Text>
            
            <TouchableOpacity
              onPress={() => handleConfirmReport(item.id)}
              className="bg-green-500 p-2 rounded mt-2"
            >
              <Text className="text-white text-center">Confirmer</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}
