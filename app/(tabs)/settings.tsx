import { useAuth, useUser } from '@clerk/clerk-expo';
import { FontAwesome } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Linking,
    ScrollView,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PermissionManager from '../../src/utils/permissionManager';

interface Settings {
  pushNotifications: boolean;
  locationEnabled: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  pushNotifications: false,
  locationEnabled: false,
  soundEnabled: true,
  vibrationEnabled: true,
};

export default function Settings() {
  const { signOut } = useAuth();
  const { user } = useUser();
  
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [hasNotificationPermission, setHasNotificationPermission] = useState(false);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);

  useEffect(() => {
    checkPermissions();
    setLoading(false);
  }, []);

  const checkPermissions = async () => {
    const permissions = await PermissionManager.checkAllPermissions();
    setHasNotificationPermission(permissions.notifications);
    setHasLocationPermission(permissions.location);
  };

  const saveSettings = async (newSettings: Partial<Settings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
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
      <SafeAreaView className="flex-1 bg-gray-50 justify-center items-center" edges={['bottom', 'left', 'right']}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-600 mt-4">Chargement des paramètres...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView>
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
            title={user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Utilisateur'}
            description={user.emailAddresses?.[0]?.emailAddress || 'Aucun email'}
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

      {/* Localisation */}
      <SectionHeader title="Localisation" />
      <SettingItem
        icon="map-marker"
        title="Autoriser la localisation"
        description="Nécessaire pour les signalements géolocalisés"
        value={settings.locationEnabled}
        onToggle={handleLocationToggle}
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
                onPress: () => Linking.openURL('mailto:nouhouprodev@gmail.com'),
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

      <TouchableOpacity
        className="flex-row items-center bg-white p-4 border-b border-gray-200"
        onPress={() => router.push("/change-password")}
      >
        <View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center mr-3">
          <FontAwesome name="lock" size={18} color="#3B82F6" />
        </View>
        <Text className="text-blue-500 font-medium text-base">Modifier le mot de passe</Text>
      </TouchableOpacity>

      {/* Espace en bas pour la navigation */}
      <View className="h-20" />
      </ScrollView>
    </SafeAreaView>
  );
}
