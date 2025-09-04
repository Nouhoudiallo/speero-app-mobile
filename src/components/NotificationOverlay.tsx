import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';
import { useAppStore } from '../store/appStore';

const NotificationOverlay: React.FC = () => {
  const { notifications, removeNotification } = useAppStore();

  const getIconName = (type: string) => {
    switch (type) {
      case 'success': return 'checkmark-circle';
      case 'error': return 'alert-circle';
      case 'warning': return 'warning';
      case 'info': return 'information-circle';
      default: return 'information-circle';
    }
  };

  const getBackgroundColor = (type: string) => {
    switch (type) {
      case 'success': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      case 'warning': return 'bg-orange-500';
      case 'info': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  if (notifications.length === 0) return null;

  return (
    <View className="absolute top-12 left-4 right-4 z-50">
      {notifications.map((notification) => (
        <Animated.View
          key={notification.id}
          className={`${getBackgroundColor(notification.type)} rounded-xl p-4 mb-2 shadow-lg flex-row items-start`}
        >
          <Ionicons
            name={getIconName(notification.type) as any}
            size={24}
            color="white"
            style={{ marginRight: 12, marginTop: 2 }}
          />
          
          <View className="flex-1">
            <Text className="text-white font-semibold text-base mb-1">
              {notification.title}
            </Text>
            <Text className="text-white text-sm opacity-90">
              {notification.message}
            </Text>
            
            {notification.action && (
              <TouchableOpacity
                onPress={notification.action.onPress}
                className="mt-3 bg-white bg-opacity-20 rounded-lg px-3 py-2 self-start"
              >
                <Text className="text-white font-medium text-sm">
                  {notification.action.label}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            onPress={() => removeNotification(notification.id)}
            className="ml-2 p-1"
          >
            <Ionicons name="close" size={20} color="white" />
          </TouchableOpacity>
        </Animated.View>
      ))}
    </View>
  );
};

export default NotificationOverlay;
