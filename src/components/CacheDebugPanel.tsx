import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useCacheStatus } from '../hooks/useSmartCache';

interface CacheDebugProps {
  visible?: boolean;
}

const CacheDebugPanel: React.FC<CacheDebugProps> = ({ visible = false }) => {
  const {
    isInitialized,
    cacheStatus,
    cacheAges,
    invalidateCache,
    cacheValidityPeriod,
  } = useCacheStatus();

  if (!visible) return null;

  const formatAge = (age: number | null) => {
    if (!age) return 'Vide';
    const minutes = Math.floor(age / 60000);
    const seconds = Math.floor((age % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'valid': return 'text-green-600';
      case 'expired': return 'text-orange-600';
      case 'empty': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'valid': return 'checkmark-circle';
      case 'expired': return 'time';
      case 'empty': return 'alert-circle';
      default: return 'help-circle';
    }
  };

  return (
    <View className="bg-gray-800 m-4 p-4 rounded-lg">
      <View className="flex-row items-center mb-3">
        <Ionicons name="settings" size={16} color="white" />
        <Text className="text-white font-bold ml-2">Cache Debug</Text>
      </View>

      <Text className="text-gray-300 text-xs mb-2">
        Initialisé: {isInitialized ? '✅' : '❌'} | 
        Validité: {Math.floor(cacheValidityPeriod / 60000)}min
      </Text>

      {Object.entries(cacheStatus).map(([type, status]) => (
        <View key={type} className="flex-row items-center justify-between py-1">
          <View className="flex-row items-center flex-1">
            <Ionicons 
              name={getStatusIcon(status) as any} 
              size={12} 
              color={status === 'valid' ? '#10B981' : status === 'expired' ? '#F59E0B' : '#EF4444'} 
            />
            <Text className="text-white text-xs ml-2 capitalize">{type}</Text>
          </View>
          
          <Text className={`text-xs ${getStatusColor(status)}`}>
            {status} ({formatAge(cacheAges[type as keyof typeof cacheAges])})
          </Text>
          
          <TouchableOpacity
            onPress={() => invalidateCache(type as any)}
            className="ml-2 p-1"
          >
            <Ionicons name="refresh" size={12} color="#9CA3AF" />
          </TouchableOpacity>
        </View>
      ))}

      <TouchableOpacity
        onPress={() => invalidateCache()}
        className="bg-red-600 rounded px-3 py-1 mt-2"
      >
        <Text className="text-white text-xs text-center">Vider tout le cache</Text>
      </TouchableOpacity>
    </View>
  );
};

export default CacheDebugPanel;
