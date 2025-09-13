import { Button } from '@/src/components/UI';
import NotificationService, { NotificationTestResult } from '@/src/services/notificationService';
import * as Notifications from 'expo-notifications';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Logger from '../utils/logger';

interface NotificationPanelProps {
  className?: string;
}

export const NotificationTestPanel: React.FC<NotificationPanelProps> = ({ 
  className = '' 
}) => {
  const [testResult, setTestResult] = useState<NotificationTestResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [scheduledCount, setScheduledCount] = useState(0);

  useEffect(() => {
    checkNotificationStatus();
    updateScheduledCount();

    // Écouter les notifications reçues
    const subscription = Notifications.addNotificationReceivedListener(notification => {
      Logger.debug('Notification reçue:', notification);
      updateScheduledCount();
    });

    return () => subscription.remove();
  }, []);

  const checkNotificationStatus = async () => {
    setIsLoading(true);
    try {
      const result = await NotificationService.checkNotificationSupport();
      setTestResult(result);
    } catch (error) {
      Logger.error('Erreur lors de la vérification:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateScheduledCount = async () => {
    try {
      const scheduled = await NotificationService.getScheduledNotifications();
      setScheduledCount(scheduled.length);
    } catch (error) {
      Logger.error('Erreur lors du comptage:', error);
    }
  };

  const handleTestNotification = async () => {
    setIsLoading(true);
    try {
      const success = await NotificationService.sendTestNotification();
      if (success) {
        // Actualiser le statut après le test
        await checkNotificationStatus();
        await updateScheduledCount();
      }
    } catch (error) {
      Logger.error('Erreur lors du test:', error);
      Alert.alert('Erreur', 'Impossible d\'effectuer le test de notification.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestPermissions = async () => {
    setIsLoading(true);
    try {
      const granted = await NotificationService.requestPermissions();
      if (granted) {
        Alert.alert('Succès', 'Permissions accordées ! Vous pouvez maintenant tester les notifications.');
        await checkNotificationStatus();
      }
    } catch (error) {
      Logger.error('Erreur lors de la demande:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelAll = async () => {
    setIsLoading(true);
    try {
      await NotificationService.cancelAllNotifications();
      await updateScheduledCount();
    } catch (error) {
      Logger.error('Erreur lors de l\'annulation:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = () => {
    if (!testResult) return 'text-gray-500';
    if (testResult.isExpoGo) return 'text-yellow-600';
    if (!testResult.canReceiveNotifications) return 'text-red-600';
    return 'text-green-600';
  };

  const getStatusIcon = () => {
    if (!testResult) return '⏳';
    if (testResult.isExpoGo) return '⚠️';
    if (!testResult.canReceiveNotifications) return '❌';
    return '✅';
  };

  return (
    <SafeAreaView className={`bg-white ${className}`}>
      <ScrollView className="p-4">
        <Text className="text-2xl font-bold mb-6 text-center">
          🔔 Test des Notifications
        </Text>

        {/* Statut */}
        <View className="bg-gray-50 p-4 rounded-lg mb-6">
          <Text className="text-lg font-semibold mb-2">
            {getStatusIcon()} Statut des notifications
          </Text>
          
          {testResult && (
            <View className="space-y-2">
              <Text className={`${getStatusColor()} font-medium`}>
                {testResult.message}
              </Text>
              
              <View className="mt-3 space-y-1">
                <Text className="text-sm text-gray-600">
                  📱 Appareil physique: {testResult.isPhysicalDevice ? '✅ Oui' : '❌ Non'}
                </Text>
                <Text className="text-sm text-gray-600">
                  🏗️ Expo Go: {testResult.isExpoGo ? '⚠️ Oui (limité)' : '✅ Non (complet)'}
                </Text>
                <Text className="text-sm text-gray-600">
                  🔔 Peut recevoir: {testResult.canReceiveNotifications ? '✅ Oui' : '❌ Non'}
                </Text>
                <Text className="text-sm text-gray-600">
                  ⏰ Notifications programmées: {scheduledCount}
                </Text>
              </View>
            </View>
          )}
          
          <Button
            title={isLoading ? "Vérification..." : "🔄 Actualiser le statut"}
            onPress={checkNotificationStatus}
            disabled={isLoading}
            className="mt-3"
          />
        </View>

        {/* Actions */}
        <View className="space-y-4">
          {testResult?.isExpoGo && (
            <View className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
              <Text className="text-yellow-800 font-medium mb-2">
                ⚠️ Limitation Expo Go
              </Text>
              <Text className="text-yellow-700 text-sm">
                Les notifications ne fonctionnent pas complètement dans Expo Go. 
                Créez un development build avec 'eas build --profile development' 
                pour tester les notifications.
              </Text>
            </View>
          )}

          {!testResult?.canReceiveNotifications && !testResult?.isExpoGo && (
            <Button
              title="🔐 Demander les permissions"
              onPress={handleRequestPermissions}
              disabled={isLoading}
              className="bg-blue-600"
            />
          )}

          <Button
            title={isLoading ? "Envoi en cours..." : "🧪 Tester les notifications"}
            onPress={handleTestNotification}
            disabled={isLoading || testResult?.isExpoGo}
            className={testResult?.canReceiveNotifications ? "bg-green-600" : "bg-gray-400"}
          />

          {scheduledCount > 0 && (
            <Button
              title={isLoading ? "Annulation..." : `🗑️ Annuler toutes (${scheduledCount})`}
              onPress={handleCancelAll}
              disabled={isLoading}
              className="bg-red-600"
            />
          )}
        </View>

        {/* Instructions */}
        <View className="mt-8 bg-blue-50 border border-blue-200 p-4 rounded-lg">
          <Text className="text-blue-800 font-medium mb-2">
            💡 Instructions
          </Text>
          <Text className="text-blue-700 text-sm leading-5">
            1. Si vous utilisez Expo Go, les notifications sont limitées{'\n'}
            2. Pour un test complet, utilisez un development build{'\n'}
            3. Les permissions sont requises sur appareil physique{'\n'}
            4. Le test envoie 2 notifications : une immédiate et une programmée
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default NotificationTestPanel;
