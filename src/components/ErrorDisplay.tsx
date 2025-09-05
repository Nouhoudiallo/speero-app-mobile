import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, Modal } from 'react-native';
import { X, AlertCircle, RefreshCw } from 'lucide-react-native';

interface ErrorDisplayProps {
  visible: boolean;
  error: {
    title: string;
    message: string;
    details?: any;
    type: 'network' | 'database' | 'authentication' | 'unknown';
    canRetry?: boolean;
  } | null;
  onClose: () => void;
  onRetry?: () => void;
}

/**
 * Composant d'affichage d'erreurs pour le débogage de l'authentification
 * Affiche les erreurs de manière visible avec options de retry
 */
export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  visible,
  error,
  onClose,
  onRetry
}) => {
  const [showDetails, setShowDetails] = useState(false);

  if (!visible || !error) return null;

  const getErrorIcon = () => {
    switch (error.type) {
      case 'network':
        return '🌐';
      case 'database':
        return '🗄️';
      case 'authentication':
        return '🔐';
      default:
        return '⚠️';
    }
  };

  const getErrorColor = () => {
    switch (error.type) {
      case 'network':
        return 'bg-orange-500';
      case 'database':
        return 'bg-red-500';
      case 'authentication':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-4">
        <View className="bg-white rounded-2xl p-6 w-full max-w-sm">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <Text className="text-2xl mr-2">{getErrorIcon()}</Text>
              <Text className="text-lg font-bold text-gray-800">
                {error.title}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View className={`${getErrorColor()} rounded-lg p-3 mb-4`}>
            <Text className="text-white text-sm">
              {error.message}
            </Text>
          </View>

          {error.details && (
            <View className="mb-4">
              <TouchableOpacity
                onPress={() => setShowDetails(!showDetails)}
                className="flex-row items-center"
              >
                <AlertCircle size={16} color="#6B7280" />
                <Text className="text-gray-600 text-sm ml-1">
                  {showDetails ? 'Masquer' : 'Voir'} les détails techniques
                </Text>
              </TouchableOpacity>
              
              {showDetails && (
                <View className="bg-gray-100 rounded p-3 mt-2">
                  <Text className="text-xs text-gray-600 font-mono">
                    {typeof error.details === 'string' 
                      ? error.details 
                      : JSON.stringify(error.details, null, 2)}
                  </Text>
                </View>
              )}
            </View>
          )}

          <View className="flex-row space-x-3">
            <TouchableOpacity
              onPress={onClose}
              className="flex-1 bg-gray-200 rounded-lg py-3"
            >
              <Text className="text-gray-800 text-center font-medium">
                Fermer
              </Text>
            </TouchableOpacity>
            
            {error.canRetry && onRetry && (
              <TouchableOpacity
                onPress={() => {
                  onClose();
                  onRetry();
                }}
                className="flex-1 bg-blue-600 rounded-lg py-3 flex-row items-center justify-center"
              >
                <RefreshCw size={16} color="white" />
                <Text className="text-white text-center font-medium ml-1">
                  Réessayer
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};