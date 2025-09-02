import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  size?: 'small' | 'medium' | 'large';
  icon?: string;
  disabled?: boolean;
  className?: string;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  icon,
  disabled = false,
  className = '',
}: ButtonProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return 'bg-blue-600 shadow-lg';
      case 'secondary':
        return 'bg-gray-200 border border-gray-300';
      case 'danger':
        return 'bg-red-500 shadow-lg';
      case 'success':
        return 'bg-green-500 shadow-lg';
      default:
        return 'bg-blue-600 shadow-lg';
    }
  };

  const getTextStyles = () => {
    switch (variant) {
      case 'primary':
        return 'text-white font-semibold';
      case 'secondary':
        return 'text-gray-700 font-semibold';
      case 'danger':
        return 'text-white font-semibold';
      case 'success':
        return 'text-white font-semibold';
      default:
        return 'text-white font-semibold';
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return 'px-4 py-2 rounded-lg';
      case 'medium':
        return 'px-6 py-3 rounded-xl';
      case 'large':
        return 'px-8 py-4 rounded-2xl';
      default:
        return 'px-6 py-3 rounded-xl';
    }
  };

  const getTextSize = () => {
    switch (size) {
      case 'small':
        return 'text-sm';
      case 'medium':
        return 'text-base';
      case 'large':
        return 'text-lg';
      default:
        return 'text-base';
    }
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      className={`${getVariantStyles()} ${getSizeStyles()} ${disabled ? 'opacity-50' : ''} ${className}`}
    >
      <View className="flex-row items-center justify-center">
        {icon && (
          <Ionicons
            name={icon as any}
            size={size === 'small' ? 16 : size === 'large' ? 24 : 20}
            color={variant === 'secondary' ? '#374151' : 'white'}
            style={{ marginRight: 8 }}
          />
        )}
        <Text className={`${getTextStyles()} ${getTextSize()}`}>
          {title}
        </Text>
      </View>
    </TouchableOpacity>
  );
}
