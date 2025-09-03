import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';

interface SyncToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
  visible: boolean;
  onDismiss?: () => void;
  duration?: number;
}

export const SyncToast: React.FC<SyncToastProps> = ({
  message,
  type = 'info',
  visible,
  onDismiss,
  duration = 3000
}) => {
  const [fadeAnim] = React.useState(new Animated.Value(0));

  React.useEffect(() => {
    if (visible) {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.delay(duration),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        })
      ]).start(() => {
        if (onDismiss) {
          onDismiss();
        }
      });
    }
  }, [visible, duration, fadeAnim, onDismiss]);

  const getBackgroundColor = () => {
    switch (type) {
      case 'success': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      case 'info': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'success': return 'checkmark-circle';
      case 'error': return 'alert-circle';
      case 'info': return 'information-circle';
      default: return 'information-circle';
    }
  };

  if (!visible) return null;

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [
          {
            translateY: fadeAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [-20, 0],
            }),
          },
        ],
      }}
      className="absolute top-16 left-4 right-4 z-50"
    >
      <View className={`${getBackgroundColor()} rounded-xl p-4 flex-row items-center shadow-lg`}>
        <Ionicons 
          name={getIcon() as any} 
          size={24} 
          color="white" 
        />
        <Text className="text-white font-medium text-sm ml-3 flex-1">
          {message}
        </Text>
        {onDismiss && (
          <TouchableOpacity onPress={onDismiss} className="ml-2 p-1">
            <Ionicons name="close" size={18} color="white" />
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
};

export default SyncToast;
