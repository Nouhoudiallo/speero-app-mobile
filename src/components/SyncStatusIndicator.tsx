import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';
import { useSync } from '../hooks/useAppStore';

const SyncStatusIndicator: React.FC = () => {
  const { isOnline, hasPendingActions, pendingActions } = useSync();

  if (isOnline && !hasPendingActions) {
    return null; // Tout va bien, pas besoin d'afficher quoi que ce soit
  }

  return (
    <View className="bg-gray-800 px-4 py-2 mx-4 mt-2 rounded-lg flex-row items-center">
      {!isOnline ? (
        <>
          <Ionicons name="cloud-offline" size={16} color="#EF4444" />
          <Text className="text-red-400 text-sm ml-2 flex-1">Mode hors ligne</Text>
        </>
      ) : hasPendingActions ? (
        <>
          <Ionicons name="sync" size={16} color="#F59E0B" />
          <Text className="text-orange-400 text-sm ml-2 flex-1">
            Synchronisation... ({pendingActions.length})
          </Text>
        </>
      ) : null}
    </View>
  );
};

export default SyncStatusIndicator;
