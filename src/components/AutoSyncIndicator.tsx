import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useAutoSync } from '../hooks/useAutoSync';

interface AutoSyncIndicatorProps {
  compact?: boolean;
  showButton?: boolean;
  className?: string;
}

export const AutoSyncIndicator: React.FC<AutoSyncIndicatorProps> = ({ 
  compact = false, 
  showButton = true,
  className = '' 
}) => {
  const { getSyncDetails, forceSync, clearError } = useAutoSync();
  const details = getSyncDetails();

  if (!details.isReady && !details.isSyncing && !details.error) {
    // N'afficher rien pendant l'initialisation silencieuse
    return null;
  }

  const getStatusColor = () => {
    if (details.isSyncing) return 'text-blue-600';
    if (details.error) return 'text-red-600';
    if (details.isReady) return 'text-green-600';
    return 'text-gray-500';
  };

  const getBackgroundColor = () => {
    if (details.isSyncing) return 'bg-blue-50 border-blue-200';
    if (details.error) return 'bg-red-50 border-red-200';
    if (details.isReady) return 'bg-green-50 border-green-200';
    return 'bg-gray-50 border-gray-200';
  };

  if (compact) {
    return (
      <View className={`flex-row items-center ${className}`}>
        {details.isSyncing && (
          <ActivityIndicator size="small" color="#3B82F6" className="mr-2" />
        )}
        <Text className={`text-sm ${getStatusColor()}`}>
          {details.statusText}
        </Text>
      </View>
    );
  }

  return (
    <View className={`p-3 rounded-lg border ${getBackgroundColor()} ${className}`}>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          {details.isSyncing && (
            <ActivityIndicator size="small" color="#3B82F6" className="mr-3" />
          )}
          <View className="flex-1">
            <Text className={`text-sm font-medium ${getStatusColor()}`}>
              {details.statusText}
            </Text>
            {details.syncCount > 0 && !compact && (
              <Text className="text-xs text-gray-500 mt-1">
                {details.syncCount} synchronisation{details.syncCount > 1 ? 's' : ''} effectuée{details.syncCount > 1 ? 's' : ''}
              </Text>
            )}
          </View>
        </View>
        
        {showButton && details.canSync && !details.isSyncing && (
          <TouchableOpacity
            onPress={details.error ? clearError : forceSync}
            className={`px-3 py-2 rounded-md ${
              details.error 
                ? 'bg-red-100 border border-red-300' 
                : 'bg-blue-100 border border-blue-300'
            }`}
            activeOpacity={0.7}
          >
            <Text className={`text-xs font-medium ${
              details.error ? 'text-red-700' : 'text-blue-700'
            }`}>
              {details.error ? 'Effacer' : 'Sync'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {details.error && !compact && (
        <Text className="text-xs text-red-600 mt-2">
          Appuyez sur "Effacer" pour réessayer la synchronisation
        </Text>
      )}
    </View>
  );
};

export default AutoSyncIndicator;
