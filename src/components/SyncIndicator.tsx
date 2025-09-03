import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useCloudSync } from '../hooks/useCloudSync';

interface SyncIndicatorProps {
  showText?: boolean;
  onPress?: () => void;
  size?: 'small' | 'medium' | 'large';
}

export const SyncIndicator: React.FC<SyncIndicatorProps> = ({
  showText = true,
  onPress,
  size = 'medium'
}) => {
  const { 
    syncStatus, 
    triggerSync, 
    getSyncStatusText, 
    getSyncStatusColor,
    getSyncDetails,
    canSync
  } = useCloudSync();

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else if (canSync) {
      triggerSync();
    }
  };

  const getIconSize = () => {
    switch (size) {
      case 'small': return 16;
      case 'large': return 24;
      default: return 20;
    }
  };

  const getTextSize = () => {
    switch (size) {
      case 'small': return 'text-xs';
      case 'large': return 'text-base';
      default: return 'text-sm';
    }
  };

  const getPaddingSize = () => {
    switch (size) {
      case 'small': return 'px-2 py-1';
      case 'large': return 'px-4 py-3';
      default: return 'px-3 py-2';
    }
  };

  const getIcon = () => {
    if (syncStatus.isPending) {
      return <ActivityIndicator size="small" color={getSyncStatusColor()} />;
    }
    if (syncStatus.isOffline) {
      return <Ionicons name="cloud-offline-outline" size={getIconSize()} color={getSyncStatusColor()} />;
    }
    if (syncStatus.error) {
      return <Ionicons name="warning-outline" size={getIconSize()} color={getSyncStatusColor()} />;
    }
    if (syncStatus.pendingChanges > 0) {
      return <Ionicons name="cloud-upload-outline" size={getIconSize()} color={getSyncStatusColor()} />;
    }
    if (syncStatus.lastSyncAt) {
      return <Ionicons name="checkmark-circle-outline" size={getIconSize()} color={getSyncStatusColor()} />;
    }
    return <Ionicons name="cloud-outline" size={getIconSize()} color={getSyncStatusColor()} />;
  };

  const Wrapper = onPress || canSync ? TouchableOpacity : View;

  return (
    <Wrapper
      onPress={handlePress}
      disabled={!canSync && !onPress}
      className={`${getPaddingSize()} rounded-full flex-row items-center ${
        showText ? 'space-x-2' : ''
      }`}
      style={{ 
        backgroundColor: `${getSyncStatusColor()}15`,
        borderColor: `${getSyncStatusColor()}40`,
        borderWidth: 1
      }}
    >
      {getIcon()}
      {showText && (
        <Text 
          className={`${getTextSize()} font-medium`}
          style={{ color: getSyncStatusColor() }}
        >
          {getSyncStatusText()}
        </Text>
      )}
      {syncStatus.pendingChanges > 0 && !showText && (
        <View 
          className="absolute -top-1 -right-1 bg-red-500 rounded-full min-w-5 h-5 items-center justify-center"
        >
          <Text className="text-white text-xs font-bold">
            {syncStatus.pendingChanges > 9 ? '9+' : syncStatus.pendingChanges}
          </Text>
        </View>
      )}
    </Wrapper>
  );
};

export default SyncIndicator;
