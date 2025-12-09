import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Location from 'expo-location';
import { Alert, Linking } from 'react-native';
import Logger from './logger';

// Import conditionnel pour expo-notifications avec protection Expo Go
let Notifications: any = null;
const isExpoGo = Constants.appOwnership === 'expo';

if (!isExpoGo) {
  try {
    Notifications = require('expo-notifications');
    Logger.debug('📱 expo-notifications chargé avec succès');
  } catch (error) {
    Logger.warn('⚠️ expo-notifications not available in this environment:', error);
  }
} else {
  Logger.warn('⚠️ expo-notifications désactivé dans Expo Go - utilisez un development build');
}

export interface PermissionStatus {
  notifications: boolean;
  location: boolean;
  backgroundLocation?: boolean;
}

export class PermissionManager {
  static async checkAllPermissions(): Promise<PermissionStatus> {
    const locationStatus = await Location.getForegroundPermissionsAsync();
    
    let notificationStatus = { status: 'denied' };
    if (Notifications && !this.isExpoGo()) {
      try {
        notificationStatus = await Notifications.getPermissionsAsync();
      } catch (error) {
        Logger.warn('Could not check notification permissions:', error);
      }
    }

    return {
      notifications: notificationStatus.status === 'granted',
      location: locationStatus.status === 'granted',
    };
  }

  static isExpoGo(): boolean {
    return Constants.appOwnership === 'expo';
  }

  static async requestNotificationPermission(): Promise<boolean> {
    if (this.isExpoGo()) {
      Alert.alert(
        'Notifications non supportées',
        'Les notifications ne fonctionnent pas dans Expo Go. Créez un development build pour tester les notifications.'
      );
      return false;
    }

    if (!Notifications) {
      Alert.alert(
        'Erreur',
        'Le module de notifications n\'est pas disponible.'
      );
      return false;
    }

    if (!Device.isDevice) {
      Alert.alert(
        'Erreur',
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

      if (status === 'granted') {
        return true;
      }

      Alert.alert(
        'Permission refusée',
        'Pour recevoir des notifications importantes, veuillez activer les notifications dans les paramètres.',
        [
          { text: 'Plus tard', style: 'cancel' },
          { text: 'Ouvrir Paramètres', onPress: () => Linking.openSettings() },
        ]
      );

      return false;
    } catch (error) {
      Logger.error('Erreur lors de la demande de permission:', error);
      Alert.alert('Erreur', 'Impossible de demander les permissions de notification.');
      return false;
    }
  }

  static async requestLocationPermission(): Promise<boolean> {
    const { status: existingStatus } = await Location.getForegroundPermissionsAsync();
    
    if (existingStatus === 'granted') {
      return true;
    }

    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status === 'granted') {
      return true;
    }

    Alert.alert(
      'Permission refusée',
      'Pour utiliser les fonctionnalités de géolocalisation, veuillez activer la localisation dans les paramètres.',
      [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Ouvrir Paramètres', onPress: () => Linking.openSettings() },
      ]
    );

    return false;
  }

  static async requestBackgroundLocationPermission(): Promise<boolean> {
    // Vérifier d'abord si on a la permission foreground
    const foregroundStatus = await Location.getForegroundPermissionsAsync();
    if (foregroundStatus.status !== 'granted') {
      const foregroundGranted = await this.requestLocationPermission();
      if (!foregroundGranted) {
        return false;
      }
    }

    const { status } = await Location.requestBackgroundPermissionsAsync();
    
    if (status === 'granted') {
      return true;
    }

    Alert.alert(
      'Permission de localisation en arrière-plan',
      'Pour une meilleure expérience, l\'application peut utiliser votre localisation en arrière-plan pour des fonctionnalités avancées.',
      [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Ouvrir Paramètres', onPress: () => Linking.openSettings() },
      ]
    );

    return false;
  }

  static async scheduleTestNotification(): Promise<void> {
    if (this.isExpoGo()) {
      Alert.alert(
        'Non supporté',
        'Les notifications ne fonctionnent pas dans Expo Go. Utilisez un development build.'
      );
      return;
    }

    if (!Notifications) {
      Alert.alert('Erreur', 'Module de notifications non disponible.');
      return;
    }

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Test de notification 🔔',
          body: 'Les notifications fonctionnent correctement !',
        },
        trigger: null, // Notification immédiate
      });
    } catch (error) {
      Logger.error('Erreur lors de la programmation de la notification:', error);
      Alert.alert('Erreur', 'Impossible de programmer la notification de test.');
    }
  }

  static async getCurrentLocation(): Promise<Location.LocationObject | null> {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        const granted = await this.requestLocationPermission();
        if (!granted) {
          return null;
        }
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      return location;
    } catch (error) {
      Logger.error('Erreur lors de l\'obtention de la localisation:', error);
      return null;
    }
  }

  static async getLocationName(latitude: number, longitude: number): Promise<string> {
    try {
      const addresses = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (addresses.length > 0) {
        const address = addresses[0];
        return `${address.street || ''} ${address.city || ''} ${address.country || ''}`.trim();
      }

      return 'Localisation inconnue';
    } catch (error) {
      Logger.error('Erreur lors de la géolocalisation inverse:', error);
      return 'Localisation inconnue';
    }
  }
}

export default PermissionManager;
