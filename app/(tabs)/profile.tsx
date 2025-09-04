import { useAuth, useUser } from "@clerk/clerk-expo";
import { Ionicons } from '@expo/vector-icons';
import { Link, Redirect } from "expo-router";
import React from "react";
import { ActivityIndicator, Alert, Image, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useCloudUserStats } from "../../src/hooks/useCloudReports";
import { getSafeAreaStyle } from "../../src/utils/platformUtils";

export default function Profile() {
  const { signOut } = useAuth();
  const { user, isLoaded, isSignedIn } = useUser();
  const { stats: userStats, loading: isStatsLoading } = useCloudUserStats();

  if (!isLoaded || isStatsLoading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-600 mt-4">Chargement du profil...</Text>
      </SafeAreaView>
    );
  }

  if (!user) {
    return <Redirect href={"/sign-in"} />;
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

  const menuItems = [
    { title: "Modifier le profil", icon: "person-outline", color: "#6B7280" },
    { title: "Mes signalements", icon: "warning-outline", color: "#6B7280" },
    { title: "Paramètres", icon: "settings-outline", color: "#6B7280" },
    { title: "Notifications", icon: "notifications-outline", color: "#6B7280" },
    { title: "Historique des points", icon: "time-outline", color: "#6B7280" },
    { title: "Aide & Support", icon: "help-circle-outline", color: "#6B7280" },
    { title: "À propos", icon: "information-circle-outline", color: "#6B7280" },
  ];

  return (
    <SafeAreaView className="flex-1 bg-gray-50" style={getSafeAreaStyle()}>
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
                    source={{ uri: user?.imageUrl || 'https://via.placeholder.com/112/CCCCCC/FFFFFF?text=User' }}
                    className="w-full h-full rounded-full"
                    style={{ resizeMode: 'cover' }}
                  />
                </View>
                <View className="absolute -bottom-1 -right-1 w-8 h-8 bg-green-500 rounded-full border-3 border-white items-center justify-center">
                  <Ionicons name="checkmark" size={16} color="white" />
                </View>
              </View>
              
              {/* Informations utilisateur */}
              <Text className="text-white text-xl font-bold mb-1">
                {user?.firstName && user?.lastName 
                  ? `${user.firstName} ${user.lastName}` 
                  : user?.fullName || "Utilisateur"}
              </Text>
              <Text className="text-blue-200 text-base mb-2">
                {user?.primaryEmailAddress?.emailAddress}
              </Text>
              <View className="bg-blue-500 px-4 py-2 rounded-full">
                <Text className="text-white text-sm font-medium">
                  @{user?.username || "utilisateur"}
                </Text>
              </View>
              
              {/* Statistiques utilisateur simplifiées */}
              <View className="mt-6 bg-white rounded-2xl p-6">
                <Text className="text-xl font-bold text-gray-900 mb-4 text-center">
                  📊 Mes statistiques
                </Text>
                
                <View className="flex-row justify-between">
                  <View className="items-center flex-1">
                    <Text className="text-2xl font-bold text-blue-600">
                      {userStats?.totalReports || 0}
                    </Text>
                    <Text className="text-gray-600 text-center text-sm">
                      Signalements créés
                    </Text>
                  </View>
                  
                  <View className="items-center flex-1">
                    <Text className="text-2xl font-bold text-green-600">
                      {userStats?.totalConfirmations || 0}
                    </Text>
                    <Text className="text-gray-600 text-center text-sm">
                      Confirmations données
                    </Text>
                  </View>
                  
                  <View className="items-center flex-1">
                    <Text className="text-2xl font-bold text-orange-600">
                      {userStats?.recentReports || 0}
                    </Text>
                    <Text className="text-gray-600 text-center text-sm">
                      Cette semaine
                    </Text>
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
                  onPress={() => {
                    Alert.alert("Info", `Fonctionnalité "${item.title}" à venir`);
                  }}
                >
                  <View className="w-10 h-10 bg-gray-50 rounded-full items-center justify-center mr-4">
                    <Ionicons name={item.icon as any} size={20} color={item.color} />
                  </View>
                  <Text className="flex-1 text-gray-800 text-base font-medium">{item.title}</Text>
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
