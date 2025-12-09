import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

interface AppLoadingScreenProps {
  message?: string;
  showProgress?: boolean;
  progress?: number;
}

export const AppLoadingScreen: React.FC<AppLoadingScreenProps> = ({ 
  message = "Chargement...", 
  showProgress = false,
  progress = 0 
}) => {
  return (
    <View className="flex-1 items-center justify-center bg-white px-6">
      {/* Logo ou branding */}
      <View className="mb-8">
        <View className="w-20 h-20 bg-blue-500 rounded-full items-center justify-center mb-4">
          <Text className="text-white text-2xl font-bold">S</Text>
        </View>
        <Text className="text-gray-800 text-xl font-semibold text-center">
          Speero
        </Text>
      </View>

      {/* Indicateur de chargement */}
      <ActivityIndicator size="large" color="#3B82F6" className="mb-4" />
      
      {/* Message */}
      <Text className="text-gray-600 text-base text-center mb-2">
        {message}
      </Text>
      
      {/* Barre de progression optionnelle */}
      {showProgress && (
        <View className="w-48 h-2 bg-gray-200 rounded-full mt-4">
          <View 
            className="h-2 bg-blue-500 rounded-full transition-all duration-300"
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </View>
      )}
      
      {/* Conseil pour l'utilisateur */}
      <Text className="text-gray-400 text-sm text-center mt-6 px-4">
        Préparation de votre expérience personnalisée...
      </Text>
    </View>
  );
};
