import React from 'react';
import { View, ViewProps } from 'react-native';

interface CardProps extends ViewProps {
  variant?: 'default' | 'elevated' | 'outlined';
  padding?: 'none' | 'small' | 'medium' | 'large';
  children: React.ReactNode;
}

export default function Card({
  variant = 'default',
  padding = 'medium',
  children,
  className = '',
  ...props
}: CardProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case 'default':
        return 'bg-white rounded-2xl';
      case 'elevated':
        return 'bg-white rounded-2xl shadow-xl';
      case 'outlined':
        return 'bg-white rounded-2xl border border-gray-200';
      default:
        return 'bg-white rounded-2xl shadow-lg';
    }
  };

  const getPaddingStyles = () => {
    switch (padding) {
      case 'none':
        return '';
      case 'small':
        return 'p-3';
      case 'medium':
        return 'p-6';
      case 'large':
        return 'p-8';
      default:
        return 'p-6';
    }
  };

  return (
    <View
      className={`${getVariantStyles()} ${getPaddingStyles()} ${className}`}
      {...props}
    >
      {children}
    </View>
  );
}
