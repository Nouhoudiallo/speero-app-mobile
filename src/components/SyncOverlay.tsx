import React from 'react';
import { ActivityIndicator, Animated, Text, View } from 'react-native';
import { useAutoSync } from '../hooks/useAutoSync';

interface SyncOverlayProps {
  showOnlyDuringSync?: boolean;
  showSuccessToast?: boolean;
}

export const SyncOverlay: React.FC<SyncOverlayProps> = ({ 
  showOnlyDuringSync = true,
  showSuccessToast = true 
}) => {
  const { getSyncDetails } = useAutoSync();
  const details = getSyncDetails();
  const [fadeAnim] = React.useState(new Animated.Value(0));
  const [wasSync, setWasSync] = React.useState(false);

  // Animation d'apparition/disparition
  React.useEffect(() => {
    if (details.isSyncing) {
      setWasSync(true);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else if (wasSync && showSuccessToast && details.isReady && !details.error) {
      // Afficher brièvement le message de succès
      setTimeout(() => {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start(() => {
          setWasSync(false);
        });
      }, 1500); // Afficher pendant 1.5 secondes
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        if (!details.isSyncing) {
          setWasSync(false);
        }
      });
    }
  }, [details.isSyncing, details.isReady, details.error, fadeAnim, wasSync, showSuccessToast]);

  // Ne rien afficher si on veut seulement pendant la sync et qu'il n'y a pas de sync active ou récente
  if (showOnlyDuringSync && !details.isSyncing && !wasSync) {
    return null;
  }

  // Ne rien afficher pendant l'initialisation
  if (!details.isReady && !details.isSyncing && !details.error) {
    return null;
  }

  const getStatusInfo = () => {
    if (details.isSyncing) {
      return {
        bgColor: 'bg-blue-600',
        textColor: 'text-white',
        message: 'Synchronisation en cours...',
        submessage: 'Mise à jour des données entre vos appareils',
        icon: '🔄'
      };
    }
    
    if (details.error && !details.isSyncing) {
      return {
        bgColor: 'bg-red-600',
        textColor: 'text-white',
        message: 'Erreur de synchronisation',
        submessage: details.error,
        icon: '❌'
      };
    }

    // Message de succès après synchronisation
    if (wasSync && details.isReady && !details.isSyncing) {
      return {
        bgColor: 'bg-green-600',
        textColor: 'text-white',
        message: 'Synchronisation réussie !',
        submessage: 'Vos données sont maintenant à jour sur tous vos appareils',
        icon: '✅'
      };
    }

    return null;
  };

  const statusInfo = getStatusInfo();
  
  if (!statusInfo) {
    return null;
  }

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
      className="absolute top-12 left-4 right-4 z-50"
    >
      <View className={`${statusInfo.bgColor} rounded-xl p-4 shadow-lg flex-row items-center`}>
        {details.isSyncing && (
          <ActivityIndicator 
            size="small" 
            color="white" 
            style={{ marginRight: 12 }}
          />
        )}
        
        <View className="flex-1">
          <View className="flex-row items-center mb-1">
            <Text className="text-lg mr-2">{statusInfo.icon}</Text>
            <Text className={`font-semibold text-base ${statusInfo.textColor}`}>
              {statusInfo.message}
            </Text>
          </View>
          
          <Text className={`text-sm opacity-90 ${statusInfo.textColor}`}>
            {statusInfo.submessage}
          </Text>
          
          {details.syncCount > 0 && details.isSyncing && (
            <Text className={`text-xs mt-1 opacity-75 ${statusInfo.textColor}`}>
              Synchronisation #{details.syncCount + 1}
            </Text>
          )}
        </View>
        
        {details.isSyncing && (
          <View className="ml-3">
            <View className="w-8 h-8 rounded-full bg-white bg-opacity-20 items-center justify-center">
              <View className="w-6 h-6">
                <ActivityIndicator size="small" color="white" />
              </View>
            </View>
          </View>
        )}
      </View>
    </Animated.View>
  );
};

export default SyncOverlay;