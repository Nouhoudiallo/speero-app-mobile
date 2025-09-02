import { SignedIn, SignedOut, useUser } from '@clerk/clerk-expo'
import { Ionicons } from '@expo/vector-icons'
import { Link, useRouter } from 'expo-router'
import { AlertTriangle, Clock, MapPin, TrendingUp, Users } from 'lucide-react-native'
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native'

export default function Page() {
  const { user } = useUser()
  const router = useRouter()

  // Données d'exemple des bouchons récents
  const recentTraffic = [
    { id: 1, location: "Rond-point Fidel Castro", severity: "Fort", time: "Il y a 5 min", reports: 12 },
    { id: 2, location: "Route Le Prince", severity: "Moyen", time: "Il y a 8 min", reports: 7 },
    { id: 3, location: "Autoroute Fidel Castro", severity: "Faible", time: "Il y a 15 min", reports: 3 },
  ]

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "Fort": return "bg-red-500"
      case "Moyen": return "bg-orange-500"
      case "Faible": return "bg-yellow-500"
      default: return "bg-gray-500"
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "Fort": return "alert-circle"
      case "Moyen": return "warning"
      case "Faible": return "information-circle"
      default: return "information-circle"
    }
  }

  const handleQuickReport = () => {
    Alert.alert(
      "Signaler un bouchon",
      "Êtes-vous actuellement dans un embouteillage ?",
      [
        { text: "Annuler", style: "cancel" },
        { 
          text: "Oui, signaler", 
          onPress: () => router.push('/carte')
        }
      ]
    )
  }

  const trafficStats = [
    { label: "Signalements actifs", value: "23", icon: "warning" },
    { label: "Utilisateurs connectés", value: "156", icon: "people" },
    { label: "Routes surveillées", value: "12", icon: "map" },
  ]

  return (
    <ScrollView className="flex-1 bg-gray-50" showsVerticalScrollIndicator={false}>
      {/* Header amélioré */}
      <View className="bg-blue-600 px-6 pt-12 pb-8 rounded-b-3xl shadow-xl">
        <View className="flex-row justify-between items-center mb-6">
          <View className="flex-1">
            <Text className="text-white text-3xl font-bold mb-1">Speero</Text>
            <Text className="text-blue-200 text-base">Traffic en temps réel • Conakry</Text>
          </View>
          <SignedIn>
            <View className="items-end bg-blue-500 rounded-2xl p-3">
              <View className="flex-row items-center">
                <Ionicons name="person-circle" size={20} color="#BFDBFE" />
                <Text className="text-blue-200 text-sm ml-2">Connecté</Text>
              </View>
              <Text className="text-white text-base font-semibold">
                {user?.firstName || 'Chauffeur'}
              </Text>
            </View>
          </SignedIn>
        </View>

        {/* Stats en temps réel */}
        <View className="flex-row justify-between">
          {trafficStats.map((stat, index) => (
            <View key={index} className="items-center bg-blue-500 rounded-xl p-3 flex-1 mx-1">
              <Ionicons name={stat.icon as any} size={20} color="white" />
              <Text className="text-white text-lg font-bold mt-1">{stat.value}</Text>
              <Text className="text-blue-200 text-xs text-center leading-3">{stat.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Actions rapides redessinées */}
      <View className="px-6 -mt-6">
        <View className="bg-white rounded-2xl p-6 shadow-xl mb-6">
          <View className="flex-row items-center mb-4">
            <TrendingUp color="#3B82F6" size={24} />
            <Text className="text-gray-800 text-xl font-bold ml-2">Actions rapides</Text>
          </View>
          
          <View className="flex-row gap-4">
            <TouchableOpacity
              className="flex-1 bg-red-500 p-5 rounded-2xl items-center shadow-lg"
              onPress={handleQuickReport}
            >
              <View className="bg-red-400 rounded-full p-3 mb-3">
                <AlertTriangle color="white" size={28} />
              </View>
              <Text className="text-white font-bold text-base">Signaler</Text>
              <Text className="text-red-100 text-sm mt-1">un bouchon</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              className="flex-1 bg-green-500 p-5 rounded-2xl items-center shadow-lg"
              onPress={() => router.push('/carte')}
            >
              <View className="bg-green-400 rounded-full p-3 mb-3">
                <MapPin color="white" size={28} />
              </View>
              <Text className="text-white font-bold text-base">Carte</Text>
              <Text className="text-green-100 text-sm mt-1">complète</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* État du trafic en temps réel amélioré */}
      <View className="px-6">
        <View className="bg-white rounded-2xl p-6 shadow-xl">
          <View className="flex-row items-center justify-between mb-5">
            <View className="flex-row items-center">
              <Clock color="#3B82F6" size={24} />
              <Text className="text-gray-800 text-xl font-bold ml-2">Trafic en temps réel</Text>
            </View>
            <View className="bg-green-100 px-3 py-1 rounded-full">
              <Text className="text-green-700 text-xs font-semibold">● LIVE</Text>
            </View>
          </View>
          
          {recentTraffic.map((traffic, index) => (
            <TouchableOpacity 
              key={traffic.id} 
              className="border border-gray-100 rounded-xl p-4 mb-3 last:mb-0 bg-gray-50/50"
              onPress={() => router.push('/carte')}
            >
              <View className="flex-row justify-between items-start">
                <View className="flex-1 mr-4">
                  <Text className="text-gray-800 font-bold text-base mb-2">
                    {traffic.location}
                  </Text>
                  <View className="flex-row items-center">
                    <View className={`${getSeverityColor(traffic.severity)} px-3 py-1 rounded-full flex-row items-center`}>
                      <Ionicons 
                        name={getSeverityIcon(traffic.severity) as any} 
                        size={12} 
                        color="white" 
                      />
                      <Text className="text-white text-xs font-bold ml-1">
                        {traffic.severity}
                      </Text>
                    </View>
                    <Text className="text-gray-500 text-sm ml-3">
                      {traffic.time}
                    </Text>
                  </View>
                </View>
                <View className="items-center bg-blue-50 rounded-lg px-3 py-2">
                  <Users color="#3B82F6" size={16} />
                  <Text className="text-blue-600 text-sm font-bold mt-1">
                    {traffic.reports}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
          
            <TouchableOpacity 
            className="mt-4 p-4 border-2 border-blue-200 rounded-xl bg-blue-50 flex-row items-center justify-center"
            onPress={() => router.push('/carte')}
          >
            <MapPin color="#3B82F6" size={20} />
            <Text className="text-blue-600 text-center font-bold ml-2">
              Voir tous les signalements sur la carte
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Espace pour éviter que le contenu soit coupé */}
      <View className="h-6" />

      <SignedOut>
        <View className="px-6 mb-6">
          <View className="bg-blue-600 rounded-2xl p-6 shadow-xl">
            <View className="items-center">
              <View className="bg-blue-500 rounded-full p-4 mb-4">
                <Ionicons name="people" size={40} color="white" />
              </View>
              <Text className="text-white text-xl font-bold mb-2 text-center">
                Rejoignez la communauté
              </Text>
              <Text className="text-blue-100 text-center mb-6 leading-6">
                Connectez-vous pour signaler les embouteillages et aider les autres chauffeurs de Conakry
              </Text>
              <Link href="/sign-in" asChild>
                <TouchableOpacity className="bg-white px-8 py-4 rounded-xl shadow-lg w-full">
                  <Text className="text-blue-600 font-bold text-lg text-center">Se connecter</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </View>
      </SignedOut>

      {/* Padding bottom pour la navigation */}
      <View className="h-6" />
    </ScrollView>
  )
}