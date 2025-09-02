import { useAuth, useUser } from "@clerk/clerk-expo";
import { Ionicons } from '@expo/vector-icons';
import { Link, Redirect } from "expo-router";
import { Alert, Image, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function Profile() {
  const { signOut } = useAuth();
  const { user, isLoaded, isSignedIn } = useUser();

  if (!isLoaded) return null;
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

  const profileStats = [
    { label: "Signalements", value: "12", icon: "warning-outline" },
    { label: "Points", value: "340", icon: "star-outline" },
    { label: "Niveau", value: "Bronze", icon: "trophy-outline" },
  ];

  const menuItems = [
    { title: "Paramètres du compte", icon: "settings-outline", color: "#6B7280" },
    { title: "Notifications", icon: "notifications-outline", color: "#6B7280" },
    { title: "Historique", icon: "time-outline", color: "#6B7280" },
    { title: "Aide & Support", icon: "help-circle-outline", color: "#6B7280" },
    { title: "À propos", icon: "information-circle-outline", color: "#6B7280" },
  ];

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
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
                {user?.fullName || "Utilisateur"}
              </Text>
              <Text className="text-blue-200 text-base mb-2">
                {user?.primaryEmailAddress?.emailAddress}
              </Text>
              <View className="bg-blue-500 px-4 py-2 rounded-full">
                <Text className="text-white text-sm font-medium">
                  Membre depuis {new Date(user?.createdAt || '').getFullYear()}
                </Text>
              </View>
            </View>
          </View>

          {/* Statistiques */}
          <View className="px-6 -mt-8">
            <View className="bg-white rounded-2xl p-6 shadow-lg mb-6">
              <Text className="text-gray-800 text-lg font-bold mb-4">Vos statistiques</Text>
              <View className="flex-row justify-around">
                {profileStats.map((stat, index) => (
                  <View key={index} className="items-center">
                    <View className="w-12 h-12 bg-blue-50 rounded-full items-center justify-center mb-2">
                      <Ionicons name={stat.icon as any} size={24} color="#3B82F6" />
                    </View>
                    <Text className="text-2xl font-bold text-gray-800 mb-1">{stat.value}</Text>
                    <Text className="text-gray-500 text-sm text-center">{stat.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Badge de progression */}
          <View className="px-6 mb-6">
            <View className="bg-yellow-500 rounded-2xl p-6 shadow-lg">
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-white text-lg font-bold mb-2">Niveau Bronze</Text>
                  <Text className="text-yellow-100 text-sm">
                    Plus que 160 points pour le niveau Argent !
                  </Text>
                  <View className="bg-yellow-400 rounded-full h-2 mt-3">
                    <View className="bg-white rounded-full h-2" style={{ width: '68%' }} />
                  </View>
                </View>
                <View className="ml-4">
                  <Ionicons name="trophy" size={40} color="white" />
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
                    // Ici vous pouvez ajouter la navigation vers les différentes sections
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
