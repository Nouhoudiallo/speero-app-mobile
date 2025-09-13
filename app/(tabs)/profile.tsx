import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from '@expo/vector-icons';
import { Link, Redirect, router, useFocusEffect } from "expo-router";
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useRef } from "react";
import { ActivityIndicator, Alert, Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import NotificationOverlay from "../../src/components/NotificationOverlay";
import SyncStatusIndicator from "../../src/components/SyncStatusIndicator";
import { useProfileFocusSync } from "../../src/hooks/useProfileSync";
import { useUserStatsWithCache } from "../../src/hooks/useSmartCache";

export default function Profile() {
  const { signOut } = useAuth();
  const { syncOnFocus, forceSyncNow, clerkUser, isLoaded, isSignedIn, appUser } = useProfileFocusSync();
  const focusCountRef = useRef(0);
  
  // Hook intelligent pour les stats - évite le loading si cache disponible
  const {
    stats,
    isStatsLoading,
    isStatsValid,
  } = useUserStatsWithCache();

  // Synchroniser lors du focus de la page - avec protection anti-boucle
  useFocusEffect(
    useCallback(() => {
      if (clerkUser && isSignedIn) {
        focusCountRef.current++;
        console.log(`🔄 [Profile] Page en focus (${focusCountRef.current}) - synchronisation`);
        
        // Toujours synchroniser au premier focus ou quand il n'y a pas d'utilisateur
        // Pour les focus suivants, forcer la synchronisation pour voir les modifications
        syncOnFocus();
      }
    }, [clerkUser?.id, isSignedIn, syncOnFocus])
  );

  // Debug: Log des données de la base de données
  console.log('🔍 [Profile] Données de la base de données:', {
    appUser: appUser ? {
      id: appUser.id,
      first_name: appUser.first_name,
      last_name: appUser.last_name,
      username: appUser.username,
      email: appUser.email,
      image_url: appUser.image_url
    } : null,
    isLoaded,
    hasClerkUser: !!clerkUser
  });

  // Utiliser exclusivement les données de la base de données
  // Si les données ne sont pas encore chargées, on affiche un état de chargement
  const displayUser = appUser;

  if (!isLoaded || !appUser) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center" edges={['bottom', 'left', 'right']}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-600 mt-4">
          {!isLoaded ? "Chargement du profil..." : "Synchronisation des données..."}
        </Text>
      </SafeAreaView>
    );
  }

  if (!clerkUser) {
    return <Redirect href={"/sign-in"} />;
  }

  // Si l'utilisateur est connecté mais n'a pas de profil en base, proposer de le créer
  if (!appUser && isLoaded) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center px-6" edges={['bottom', 'left', 'right']}>
        <View className="bg-white rounded-2xl p-8 shadow-lg items-center w-full">
          <Ionicons name="person-add-outline" size={80} color="#3B82F6" />
          <Text className="text-gray-800 text-2xl font-bold mb-2 mt-4">
            Finaliser votre profil
          </Text>
          <Text className="text-gray-600 text-center mb-6 leading-6">
            Complétez votre profil pour profiter pleinement de l'expérience Speero
          </Text>
          <TouchableOpacity 
            onPress={() => router.push('/edit-profile')}
            className="bg-blue-600 px-8 py-4 rounded-xl shadow-lg w-full"
          >
            <Text className="text-white text-lg font-semibold text-center">Créer mon profil</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => forceSyncNow?.()}
            className="mt-4 px-6 py-3"
          >
            <Text className="text-blue-600 text-base font-medium">Actualiser les données</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleSignOut = () => {
    Alert.alert(
      "Déconnexion",
      "Êtes-vous sûr de vouloir vous déconnecter ?",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Se déconnecter", onPress: () => signOut(), style: "destructive" }
      ]
    );
  };

  // Navigation intelligente pour les éléments du menu
  const handleMenuPress = (item: any) => {
    switch (item.title) {
      case "Modifier le profil":
        router.push('/edit-profile');
        break;
      case "Mes signalements":
        router.push('/(tabs)/reports');
        break;
      case "Paramètres":
        router.push('/(tabs)/settings');
        break;
      case "Notifications":
      case "Historique des points":
      case "Aide & Support":
      case "À propos":
        Alert.alert(
          "Fonctionnalité à venir",
          `La section "${item.title}" sera bientôt disponible ! 🚀\n\nNous travaillons activement sur cette fonctionnalité pour vous offrir une expérience encore meilleure.`,
          [
            { text: "D'accord", style: "default" }
          ]
        );
        break;
      default:
        Alert.alert("Info", `Fonctionnalité "${item.title}" en cours de développement`);
    }
  };

  const menuItems = [
    { title: "Modifier le profil", icon: "person-outline", color: "#6B7280", available: true },
    { title: "Mes signalements", icon: "warning-outline", color: "#6B7280", available: true },
    { title: "Paramètres", icon: "settings-outline", color: "#6B7280", available: true },
    { title: "Notifications", icon: "notifications-outline", color: "#6B7280", available: false },
    { title: "Historique des points", icon: "time-outline", color: "#6B7280", available: false },
    { title: "Aide & Support", icon: "help-circle-outline", color: "#6B7280", available: false },
    { title: "À propos", icon: "information-circle-outline", color: "#6B7280", available: false },
  ];

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <NotificationOverlay />
      <SyncStatusIndicator />
      
      {isSignedIn ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header avec gradient */}
          <View className="bg-blue-600 px-6 pt-8 pb-16">
            <View className="items-center">
              <Text className="text-white text-2xl font-bold mb-8">Mon Profil</Text>
              
              {/* Photo de profil avec bordure */}
              <View className="relative mb-4">
                <View className="w-28 h-28 rounded-full bg-white p-1 shadow-xl">
                  <Image
                    source={{ 
                      uri: appUser?.image_url || 'https://via.placeholder.com/112/3B82F6/FFFFFF?text=' + (appUser?.username?.[0]?.toUpperCase() || 'U')
                    }}
                    className="w-full h-full rounded-full"
                    style={{ resizeMode: 'cover' }}
                  />
                </View>
                <View className="absolute -bottom-1 -right-1 w-8 h-8 bg-green-500 rounded-full border-3 border-white items-center justify-center">
                  <Ionicons name="checkmark" size={16} color="white" />
                </View>
              </View>
              
              {/* Informations utilisateur - Données exclusivement de la base de données */}
              <Text className="text-white text-xl font-bold mb-1">
                {appUser?.first_name || appUser?.last_name 
                  ? `${appUser.first_name || ''} ${appUser.last_name || ''}`.trim()
                  : appUser?.username || 'Nom non renseigné'}
              </Text>
              <Text className="text-blue-200 text-base mb-2">
                {appUser?.email || "Email non renseigné"}
              </Text>
              <View className="bg-blue-500 px-4 py-2 rounded-full">
                {appUser?.username ? (
                  <Text className="text-white text-sm font-medium">
                    @{appUser.username}
                  </Text>
                ) : (
                  <Text className="text-blue-200 italic text-sm">@Non défini</Text>
                )}
              </View>
              
            {/* Statistiques utilisateur améliorées avec cache intelligent */}
            <View className="mt-6 w-full">
              <View className="flex-row items-center justify-center mb-4">
                <Text className="text-white text-xl font-bold text-center">
                  📊 Mes statistiques
                </Text>
                {!isStatsValid && !isStatsLoading && (
                  <View className="ml-2 w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
                )}
              </View>
              
              {/* Carte principale de score */}
              <View className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl p-6 mb-4 shadow-xl">
                  <View className="flex-row items-center justify-between">
                    <View>
                      <Text className="text-white text-lg font-semibold mb-1">Score Communauté</Text>
                      <Text className="text-purple-100 text-sm">
                        Votre impact global
                      </Text>
                    </View>
                    <View className="items-center">
                      <Text className="text-white text-3xl font-bold">
                        {((stats?.totalReports || 0) * 10 + (stats?.totalConfirmations || 0) * 5)}
                      </Text>
                      <Text className="text-purple-100 text-xs">points</Text>
                    </View>
                  </View>
                  
                  {/* Barre de progression */}
                  <View className="mt-4">
                    <View className="bg-purple-400 rounded-full h-2">
                      <View 
                        className="bg-white rounded-full h-2" 
                        style={{ 
                          width: `${Math.min(100, ((stats?.totalReports || 0) * 10 + (stats?.totalConfirmations || 0) * 5) / 10)}%` 
                        }}
                      />
                    </View>
                    <Text className="text-purple-100 text-xs mt-1 text-right">
                      Niveau {Math.floor(((stats?.totalReports || 0) * 10 + (stats?.totalConfirmations || 0) * 5) / 100) + 1}
                    </Text>
                  </View>
                </View>
                
                {/* Cartes statistiques */}
                <View className="flex-row gap-4 mb-6">
                  <View className="flex-1 bg-white rounded-xl p-4 shadow-lg">
                    <View className="flex-row items-center mb-2">
                      <View className="w-8 h-8 bg-blue-100 rounded-full items-center justify-center mr-3">
                        <Ionicons name="add-circle" size={16} color="#3B82F6" />
                      </View>
                      <Text className="text-gray-600 text-xs font-medium flex-1">SIGNALEMENTS</Text>
                    </View>
                    <Text className="text-2xl font-bold text-blue-600 mb-1">
                      {stats?.totalReports || 0}
                    </Text>
                    <Text className="text-gray-500 text-xs">
                      +{stats?.recentReports || 0} cette semaine
                    </Text>
                  </View>
                  
                  <View className="flex-1 bg-white rounded-xl p-4 shadow-lg">
                    <View className="flex-row items-center mb-2">
                      <View className="w-8 h-8 bg-green-100 rounded-full items-center justify-center mr-3">
                        <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                      </View>
                      <Text className="text-gray-600 text-xs font-medium flex-1">CONFIRMATIONS</Text>
                    </View>
                    <Text className="text-2xl font-bold text-green-600 mb-1">
                      {stats?.totalConfirmations || 0}
                    </Text>
                    <Text className="text-gray-500 text-xs">
                      Fiabilité: {(stats?.totalConfirmations || 0) > 0 ? '95%' : 'N/A'}
                    </Text>
                  </View>
                </View>
                
                {/* Cartes secondaires */}
                <View className="flex-row gap-4">
                  <View className="flex-1 bg-white rounded-xl p-4 shadow-lg">
                    <View className="flex-row items-center justify-between">
                      <View>
                        <Text className="text-gray-600 text-xs font-medium mb-1">RANG MENSUEL</Text>
                        <Text className="text-xl font-bold text-orange-600">
                          #{Math.max(1, 100 - ((stats?.totalReports || 0) + (stats?.totalConfirmations || 0)))}
                        </Text>
                      </View>
                      <View className="w-8 h-8 bg-orange-100 rounded-full items-center justify-center">
                        <Ionicons name="trophy" size={16} color="#F59E0B" />
                      </View>
                    </View>
                  </View>
                  
                  <View className="flex-1 bg-white rounded-xl p-4 shadow-lg">
                    <View className="flex-row items-center justify-between">
                      <View>
                        <Text className="text-gray-600 text-xs font-medium mb-1">SÉRIE ACTIVE</Text>
                        <Text className="text-xl font-bold text-purple-600">
                          {Math.min(7, (stats?.recentReports || 0))} j
                        </Text>
                      </View>
                      <View className="w-8 h-8 bg-purple-100 rounded-full items-center justify-center">
                        <Ionicons name="flame" size={16} color="#8B5CF6" />
                      </View>
                    </View>
                  </View>
                </View>
                
                {/* Badges et achievements */}
                <View className="bg-white rounded-xl p-4 mt-4 shadow-lg">
                  <Text className="text-gray-800 font-semibold mb-3">🏆 Badges obtenus</Text>
                  <View className="flex-row flex-wrap">
                    {(stats?.totalReports || 0) >= 1 && (
                      <View className="bg-blue-50 rounded-full px-3 py-1 mr-2 mb-2 flex-row items-center">
                        <Ionicons name="star" size={12} color="#3B82F6" />
                        <Text className="text-blue-600 text-xs ml-1 font-medium">Premier signalement</Text>
                      </View>
                    )}
                    {(stats?.totalReports || 0) >= 5 && (
                      <View className="bg-green-50 rounded-full px-3 py-1 mr-2 mb-2 flex-row items-center">
                        <Ionicons name="shield-checkmark" size={12} color="#10B981" />
                        <Text className="text-green-600 text-xs ml-1 font-medium">Contributeur actif</Text>
                      </View>
                    )}
                    {(stats?.totalConfirmations || 0) >= 10 && (
                      <View className="bg-purple-50 rounded-full px-3 py-1 mr-2 mb-2 flex-row items-center">
                        <Ionicons name="eye" size={12} color="#8B5CF6" />
                        <Text className="text-purple-600 text-xs ml-1 font-medium">Observateur expert</Text>
                      </View>
                    )}
                    {((stats?.totalReports || 0) + (stats?.totalConfirmations || 0)) === 0 && (
                      <Text className="text-gray-500 text-sm italic">
                        Commencez à signaler pour débloquer des badges !
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Menu d'options */}
          <View className="px-6 mb-6">
            <View className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <Text className="text-gray-800 text-lg font-bold p-6 pb-2">Options</Text>
              {menuItems.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  className="flex-row items-center px-6 py-4 border-b border-gray-100 last:border-b-0"
                  onPress={() => handleMenuPress(item)}
                >
                  <View className="w-10 h-10 bg-gray-50 rounded-full items-center justify-center mr-4">
                    <Ionicons name={item.icon as any} size={20} color={item.color} />
                  </View>
                  <View className="flex-1 flex-row items-center">
                    <Text className="text-gray-800 text-base font-medium">{item.title}</Text>
                    {!item.available && (
                      <View className="ml-2 bg-orange-100 px-2 py-1 rounded-full">
                        <Text className="text-orange-600 text-xs font-medium">Bientôt</Text>
                      </View>
                    )}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Bouton de déconnexion */}
          <View className="px-6 mb-8">
            <TouchableOpacity
              onPress={handleSignOut}
              className="bg-red-500 rounded-2xl p-4 shadow-lg flex-row items-center justify-center"
            >
              <Ionicons name="log-out-outline" size={24} color="white" />
              <Text className="text-white text-lg font-semibold ml-3">Se déconnecter</Text>
            </TouchableOpacity>
          </View>

          {/* Version de l'app */}
          <View className="items-center pb-8">
            <Text className="text-gray-400 text-sm">
              Speero Traffic v1.0.0
            </Text>
          </View>
        </ScrollView>
      ) : (
        <View className="flex-1 items-center justify-center px-6">
          <View className="bg-white rounded-2xl p-8 shadow-lg items-center w-full">
            <Ionicons name="person-circle-outline" size={80} color="#9CA3AF" />
            <Text className="text-gray-800 text-2xl font-bold mb-2 mt-4">
              Connexion requise
            </Text>
            <Text className="text-gray-600 text-center mb-6 leading-6">
              Connectez-vous pour accéder à votre profil et contribuer à la communauté Speero
            </Text>
            <Link href="/sign-in" asChild>
              <TouchableOpacity className="bg-blue-600 px-8 py-4 rounded-xl shadow-lg w-full">
                <Text className="text-white text-lg font-semibold text-center">Se connecter</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}
