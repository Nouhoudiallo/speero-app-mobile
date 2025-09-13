import Logger from '../utils/logger';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Alert } from 'react-native';

// Configuration des notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface NotificationTestResult {
  success: boolean;
  message: string;
  canReceiveNotifications: boolean;
  isExpoGo: boolean;
  isPhysicalDevice: boolean;
}

export class NotificationService {
  static isExpoGo(): boolean {
    return Constants.appOwnership === 'expo';
  }

  static async checkNotificationSupport(): Promise<NotificationTestResult> {
    const isExpoGo = this.isExpoGo();
    const isPhysicalDevice = Device.isDevice;

    if (isExpoGo) {
      return {
        success: false,
        message: 'Les notifications ne sont pas supportées dans Expo Go. Utilisez un development build.',
        canReceiveNotifications: false,
        isExpoGo: true,
        isPhysicalDevice,
      };
    }

    if (!isPhysicalDevice) {
      return {
        success: false,
        message: 'Les notifications ne fonctionnent que sur un appareil physique.',
        canReceiveNotifications: false,
        isExpoGo: false,
        isPhysicalDevice: false,
      };
    }

    try {
      const { status } = await Notifications.getPermissionsAsync();
      
      return {
        success: true,
        message: `Statut des notifications: ${status}`,
        canReceiveNotifications: status === 'granted',
        isExpoGo: false,
        isPhysicalDevice: true,
      };
    } catch (error) {
      return {
        success: false,
        message: `Erreur lors de la vérification: ${error}`,
        canReceiveNotifications: false,
        isExpoGo: false,
        isPhysicalDevice: true,
      };
    }
  }

  static async requestPermissions(): Promise<boolean> {
    if (this.isExpoGo()) {
      Alert.alert(
        'Notifications non supportées',
        'Les notifications ne fonctionnent pas dans Expo Go. Créez un development build pour tester les notifications.'
      );
      return false;
    }

    if (!Device.isDevice) {
      Alert.alert(
        'Appareil requis',
        'Les notifications push ne fonctionnent que sur un appareil physique.'
      );
      return false;
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      
      if (existingStatus === 'granted') {
        return true;
      }

      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
          allowDisplayInCarPlay: false,
          allowCriticalAlerts: false,
          provideAppNotificationSettings: false,
          allowProvisional: false,
        },
      });

      return status === 'granted';
    } catch (error) {
      Logger.error('Erreur lors de la demande de permission:', error);
      return false;
    }
  }

  static async sendTestNotification(): Promise<boolean> {
    try {
      const support = await this.checkNotificationSupport();
      
      if (!support.success) {
        Alert.alert('Test impossible', support.message);
        return false;
      }

      if (!support.canReceiveNotifications) {
        const granted = await this.requestPermissions();
        if (!granted) {
          Alert.alert(
            'Permission refusée',
            'Veuillez autoriser les notifications dans les paramètres pour recevoir des alertes importantes.'
          );
          return false;
        }
      }

      // Programmer une notification de test
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🎉 Test réussi !',
          body: 'Les notifications fonctionnent parfaitement dans votre app Speero.',
          data: { type: 'test' },
        },
        trigger: null, // Notification immédiate
      });

      // Programmer une seconde notification dans 3 secondes pour montrer les notifications programmées
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ Notification programmée',
          body: 'Ceci est une notification envoyée 3 secondes après le test.',
          data: { type: 'scheduled_test' },
        },
        trigger: { 
          seconds: 3 
        } as Notifications.TimeIntervalTriggerInput,
      });

      Alert.alert(
        'Test envoyé !',
        'Vous devriez recevoir 2 notifications : une immédiate et une dans 3 secondes.'
      );

      return true;
    } catch (error) {
      Logger.error('Erreur lors de l\'envoi du test:', error);
      Alert.alert(
        'Erreur',
        `Impossible d'envoyer la notification de test: ${error}`
      );
      return false;
    }
  }

  static async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      Alert.alert('Succès', 'Toutes les notifications programmées ont été annulées.');
    } catch (error) {
      Logger.error('Erreur lors de l\'annulation:', error);
      Alert.alert('Erreur', 'Impossible d\'annuler les notifications.');
    }
  }

  static async getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    try {
      return await Notifications.getAllScheduledNotificationsAsync();
    } catch (error) {
      Logger.error('Erreur lors de la récupération des notifications:', error);
      return [];
    }
  }

  // Pour les notifications push (plus tard avec un serveur)
  static async registerForPushNotifications(): Promise<string | null> {
    if (this.isExpoGo()) {
      Logger.warn('Push notifications not supported in Expo Go');
      return null;
    }

    if (!Device.isDevice) {
      Logger.warn('Push notifications only work on physical devices');
      return null;
    }

    try {
      const token = await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig?.extra?.eas?.projectId,
      });
      
      Logger.debug('Push token:', token.data);
      return token.data;
    } catch (error) {
      Logger.error('Failed to get push token:', error);
      return null;
    }
  }
}

export default NotificationService;
