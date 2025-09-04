import { useAuth, useUser } from '@clerk/clerk-expo';
import { FontAwesome } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Linking,
    Modal,
    ScrollView,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import PermissionManager from '../../src/utils/permissionManager';

interface Settings {
  pushNotifications: boolean;
  locationEnabled: boolean;
  syncAutomatic: boolean;
  darkMode: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  dataUsage: 'wifi' | 'cellular' | 'both';
}

const DEFAULT_SETTINGS: Settings = {
  pushNotifications: false,
  locationEnabled: false,
  syncAutomatic: true,
  darkMode: false,
  soundEnabled: true,
  vibrationEnabled: true,
  dataUsage: 'wifi',
};

export default function Settings() {
  const { signOut } = useAuth();
  const { user } = useUser();
  
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [hasNotificationPermission, setHasNotificationPermission] = useState(false);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [showDiagnostic, setShowDiagnostic] = useState(false);
  const [showSyncDiagnostic, setShowSyncDiagnostic] = useState(false);
  const [showMigrationManager, setShowMigrationManager] = useState(false);
  const [showTestRunner, setShowTestRunner] = useState(false);

  useEffect(() => {
    loadSettings();
    checkPermissions();
  }, []);

  const loadSettings = async () => {
    try {
      const saved = await AsyncStorage.getItem('@speero_settings');
      if (saved) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
      }
    } catch (error) {
      console.error('Erreur chargement paramètres:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (newSettings: Partial<Settings>) => {
    try {
      const updated = { ...settings, ...newSettings };
      setSettings(updated);
      await AsyncStorage.setItem('@speero_settings', JSON.stringify(updated));
    } catch (error) {
      console.error('Erreur sauvegarde paramètres:', error);
    }
  };

  const checkPermissions = async () => {
    const permissions = await PermissionManager.checkAllPermissions();
    setHasNotificationPermission(permissions.notifications);
    setHasLocationPermission(permissions.location);
  };

  const handleNotificationToggle = async (value: boolean) => {
    if (value) {
      const success = await PermissionManager.requestNotificationPermission();
      if (success) {
        setHasNotificationPermission(true);
        await saveSettings({ pushNotifications: true });
      }
    } else {
      await saveSettings({ pushNotifications: false });
    }
  };

  const handleLocationToggle = async (value: boolean) => {
    if (value) {
      const success = await PermissionManager.requestLocationPermission();
      if (success) {
        setHasLocationPermission(true);
        await saveSettings({ locationEnabled: true });
      }
    } else {
      await saveSettings({ locationEnabled: false });
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnecter',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/sign-in');
          },
        },
      ]
    );
  };

  const SettingItem = ({ 
    icon, 
    title, 
    description, 
    value, 
    onToggle, 
    type = 'switch',
    onPress,
    disabled = false,
  }: {
    icon: string;
    title: string;
    description?: string;
    value?: boolean | string;
    onToggle?: (value: boolean) => void;
    type?: 'switch' | 'button' | 'info';
    onPress?: () => void;
    disabled?: boolean;
  }) => (
    <TouchableOpacity
      className={`flex-row items-center justify-between bg-white p-4 border-b border-gray-200 ${disabled ? 'opacity-50' : ''}`}
      onPress={onPress}
      disabled={disabled || type === 'switch' || type === 'info'}
    >
      <View className="flex-row items-center flex-1">
        <View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center mr-3">
          <FontAwesome name={icon as any} size={18} color="#3B82F6" />
        </View>
        <View className="flex-1">
          <Text className="text-gray-900 font-medium text-base">{title}</Text>
          {description && (
            <Text className="text-gray-500 text-sm mt-1">{description}</Text>
          )}
        </View>
      </View>
      
      {type === 'switch' && (
        <Switch
          value={value as boolean}
          onValueChange={onToggle}
          trackColor={{ false: '#E5E7EB', true: '#93C5FD' }}
          thumbColor={value ? '#3B82F6' : '#9CA3AF'}
          disabled={disabled}
        />
      )}
      
      {type === 'button' && (
        <FontAwesome name="chevron-right" size={16} color="#9CA3AF" />
      )}
      
      {type === 'info' && (
        <Text className="text-gray-500 text-sm">{value}</Text>
      )}
    </TouchableOpacity>
  );

  const SectionHeader = ({ title }: { title: string }) => (
    <View className="bg-gray-50 px-4 py-3 border-b border-gray-200">
      <Text className="text-gray-600 font-medium text-sm uppercase tracking-wide">
        {title}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 justify-center items-center">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-600 mt-4">Chargement des paramètres...</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white pt-12 pb-6 px-4 border-b border-gray-200">
        <Text className="text-2xl font-bold text-gray-900 mb-2">Paramètres</Text>
        <Text className="text-gray-600">
          Personnalisez votre expérience d'utilisation
        </Text>
      </View>

      {/* Profil utilisateur */}
      {user && (
        <>
          <SectionHeader title="Profil" />
          <SettingItem
            icon="user"
            title={user.firstName ? `${user.firstName} ${user.lastName}` : 'Utilisateur'}
            description={user.emailAddresses[0]?.emailAddress || 'Aucun email'}
            type="info"
          />
        </>
      )}

      {/* Notifications */}
      <SectionHeader title="Notifications" />
      <SettingItem
        icon="bell"
        title="Notifications push"
        description="Recevez des alertes importantes"
        value={settings.pushNotifications}
        onToggle={handleNotificationToggle}
      />
      <SettingItem
        icon="volume-up"
        title="Son des notifications"
        description="Activer le son pour les notifications"
        value={settings.soundEnabled}
        onToggle={(value) => saveSettings({ soundEnabled: value })}
        disabled={!settings.pushNotifications}
      />
      <SettingItem
        icon="mobile"
        title="Vibration"
        description="Activer la vibration pour les notifications"
        value={settings.vibrationEnabled}
        onToggle={(value) => saveSettings({ vibrationEnabled: value })}
        disabled={!settings.pushNotifications}
      />
      {settings.pushNotifications && (
        <SettingItem
          icon="send"
          title="Tester les notifications"
          description="Envoyer une notification de test"
          type="button"
          onPress={async () => {
            try {
              await PermissionManager.scheduleTestNotification();
              Alert.alert('Test envoyé', 'Une notification de test a été programmée.');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible d\'envoyer la notification de test.');
            }
          }}
        />
      )}

      {/* Localisation */}
      <SectionHeader title="Localisation" />
      <SettingItem
        icon="map-marker"
        title="Autoriser la localisation"
        description="Nécessaire pour les signalements géolocalisés"
        value={settings.locationEnabled}
        onToggle={handleLocationToggle}
      />
      {settings.locationEnabled && (
        <SettingItem
          icon="location-arrow"
          title="Tester la localisation"
          description="Obtenir votre position actuelle"
          type="button"
          onPress={async () => {
            try {
              const location = await PermissionManager.getCurrentLocation();
              if (location) {
                const locationName = await PermissionManager.getLocationName(
                  location.coords.latitude, 
                  location.coords.longitude
                );
                Alert.alert(
                  'Position trouvée', 
                  `Latitude: ${location.coords.latitude.toFixed(4)}\nLongitude: ${location.coords.longitude.toFixed(4)}\n\nAdresse: ${locationName}`
                );
              } else {
                Alert.alert('Erreur', 'Impossible d\'obtenir votre position.');
              }
            } catch (error) {
              Alert.alert('Erreur', 'Erreur lors de la récupération de la position.');
            }
          }}
        />
      )}

      {/* Synchronisation */}
      <SectionHeader title="Synchronisation" />
      <SettingItem
        icon="refresh"
        title="Synchronisation automatique"
        description="Synchroniser automatiquement vos données"
        value={settings.syncAutomatic}
        onToggle={(value) => saveSettings({ syncAutomatic: value })}
      />

      {/* Utilisation des données */}
      <SectionHeader title="Données" />
      <SettingItem
        icon="wifi"
        title="Utilisation des données"
        description={
          settings.dataUsage === 'wifi' 
            ? 'Wi-Fi uniquement' 
            : settings.dataUsage === 'cellular' 
            ? 'Données mobiles uniquement' 
            : 'Wi-Fi et données mobiles'
        }
        type="button"
        onPress={() => {
          Alert.alert(
            'Utilisation des données',
            'Choisissez quand utiliser les données',
            [
              {
                text: 'Wi-Fi uniquement',
                onPress: () => saveSettings({ dataUsage: 'wifi' }),
              },
              {
                text: 'Données mobiles',
                onPress: () => saveSettings({ dataUsage: 'cellular' }),
              },
              {
                text: 'Les deux',
                onPress: () => saveSettings({ dataUsage: 'both' }),
              },
              { text: 'Annuler', style: 'cancel' },
            ]
          );
        }}
      />

      {/* Apparence */}
      <SectionHeader title="Apparence" />
      <SettingItem
        icon="moon-o"
        title="Mode sombre"
        description="Utiliser le thème sombre (bientôt disponible)"
        value={settings.darkMode}
        onToggle={(value) => saveSettings({ darkMode: value })}
        disabled={true}
      />

      {/* À propos */}
      <SectionHeader title="À propos" />
      <SettingItem
        icon="info-circle"
        title="Version de l'application"
        description="Informations sur la version"
        value="1.0.0"
        type="info"
      />
      <SettingItem
        icon="shield"
        title="Politique de confidentialité"
        description="Consultez notre politique de confidentialité"
        type="button"
        onPress={() => {
          Alert.alert(
            'Politique de confidentialité', 
            'Cette fonctionnalité sera disponible prochainement. Vos données sont protégées selon les standards de sécurité les plus élevés.'
          );
        }}
      />
      <SettingItem
        icon="file-text-o"
        title="Conditions d'utilisation"
        description="Consultez nos conditions d'utilisation"
        type="button"
        onPress={() => {
          Alert.alert(
            'Conditions d\'utilisation', 
            'Cette fonctionnalité sera disponible prochainement.'
          );
        }}
      />

      {/* Support */}
      <SectionHeader title="Support" />
      <SettingItem
        icon="envelope"
        title="Nous contacter"
        description="Besoin d'aide ? Contactez notre équipe"
        type="button"
        onPress={() => {
          Alert.alert(
            'Nous contacter',
            'Choisissez votre méthode de contact',
            [
              {
                text: 'Email',
                onPress: () => Linking.openURL('mailto:support@speero.app'),
              },
              { text: 'Annuler', style: 'cancel' },
            ]
          );
        }}
      />
      <SettingItem
        icon="star"
        title="Évaluer l'application"
        description="Donnez-nous votre avis sur l'App Store"
        type="button"
        onPress={() => {
          Alert.alert('Évaluer l\'application', 'Fonctionnalité à implémenter pour rediriger vers l\'App Store');
        }}
      />
      <SettingItem
        icon="wrench"
        title="Diagnostic des permissions"
        description="Vérifier le statut des permissions"
        type="button"
        onPress={() => setShowDiagnostic(true)}
      />
      <SettingItem
        icon="cloud"
        title="Diagnostic de synchronisation"
        description="Vérifier l'état de la synchronisation"
        type="button"
        onPress={() => setShowSyncDiagnostic(true)}
      />
      <SettingItem
        icon="database"
        title="Migration Hybride"
        description="Résoudre les erreurs UUID avec Drizzle + Supabase"
        type="button"
        onPress={() => setShowMigrationManager(true)}
      />
      <SettingItem
        icon="flask"
        title="Tests Hybrides"
        description="Tester l'architecture Drizzle + Supabase"
        type="button"
        onPress={() => setShowTestRunner(true)}
      />

      {/* Déconnexion */}
      <SectionHeader title="Compte" />
      <TouchableOpacity
        className="flex-row items-center bg-white p-4 border-b border-gray-200"
        onPress={handleSignOut}
      >
        <View className="w-10 h-10 bg-red-100 rounded-full items-center justify-center mr-3">
          <FontAwesome name="sign-out" size={18} color="#EF4444" />
        </View>
        <Text className="text-red-600 font-medium text-base">Se déconnecter</Text>
      </TouchableOpacity>

      {/* Espace en bas pour la navigation */}
      <View className="h-20" />

      {/* Modal de diagnostic */}
      <Modal
        visible={showDiagnostic}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <View className="flex-1 bg-white">
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200">
            <Text className="text-xl font-bold">Diagnostic des permissions</Text>
            <TouchableOpacity
              onPress={() => setShowDiagnostic(false)}
              className="p-2"
            >
              <FontAwesome name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <View className="flex-1 items-center justify-center p-6">
            <Text className="text-gray-600 text-center">
              Fonctionnalité de diagnostic des permissions sera disponible prochainement.
            </Text>
          </View>
        </View>
      </Modal>

      {/* Modal de diagnostic de synchronisation */}
      <Modal
        visible={showSyncDiagnostic}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <View className="flex-1 bg-white">
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200">
            <Text className="text-xl font-bold">Diagnostic Sync</Text>
            <TouchableOpacity
              onPress={() => setShowSyncDiagnostic(false)}
              className="p-2"
            >
              <FontAwesome name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <View className="flex-1 items-center justify-center p-6">
            <Text className="text-gray-600 text-center">
              Diagnostic de synchronisation non disponible en mode cloud.
            </Text>
          </View>
        </View>
      </Modal>

      {/* Modal de migration hybride */}
      <Modal
        visible={showMigrationManager}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <View className="flex-1 bg-white">
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200 pt-12">
            <Text className="text-xl font-bold">Migration Cloud</Text>
            <TouchableOpacity
              onPress={() => setShowMigrationManager(false)}
              className="p-2"
            >
              <FontAwesome name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <View className="flex-1 items-center justify-center p-6">
            <Text className="text-gray-600 text-center">
              L'application utilise maintenant une architecture 100% cloud.
            </Text>
          </View>
        </View>
      </Modal>

      {/* Modal de test hybride */}
      <Modal
        visible={showTestRunner}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <View className="flex-1 bg-white">
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200 pt-12">
            <Text className="text-xl font-bold">Tests Hybrides</Text>
            <TouchableOpacity
              onPress={() => setShowTestRunner(false)}
              className="p-2"
            >
              <FontAwesome name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <View className="flex-1 items-center justify-center p-6">
            <Text className="text-gray-600 text-center">
              Tests hybrides non nécessaires en mode cloud.
            </Text>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
