import { api } from '@/convex/_generated/api'
import { SignedIn } from '@clerk/clerk-expo'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from 'convex/react'
import { useRouter } from 'expo-router'
import { Activity, CheckCircle, Clock, MapPin, Users } from 'lucide-react-native'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native'



export default function Page() {

  const router = useRouter()
  const reports = useQuery(api.report.GetAllReportsWithCounts)
  const [confirmationCounts, setConfirmationCounts] = useState<Record<string, number>>({})

console.log(reports);

const statsData = useMemo(() => {
  if (!reports) {
    return [
      { title: 'Total', value: '...', icon: 'list-outline' as const },
      { title: 'Élevée', value: '...', icon: 'flame-outline' as const },
      { title: 'Moyenne', value: '...', icon: 'alert-circle-outline' as const },
      { title: 'Faible', value: '...', icon: 'information-circle-outline' as const },
    ];
  }
  const total = reports.length;
  const high = reports.filter(r => r.severity === 'high').length;
  const medium = reports.filter(r => r.severity === 'medium').length;
  const low = reports.filter(r => r.severity === 'low').length;
  return [
    { title: 'Total', value: total, icon: 'list-outline' as const },
    { title: 'Élevée', value: high, icon: 'flame-outline' as const },
    { title: 'Moyenne', value: medium, icon: 'alert-circle-outline' as const },
    { title: 'Faible', value: low, icon: 'information-circle-outline' as const },
  ];
}, [reports]);



  // Charger le nombre de confirmations pour chaque rapport
  useEffect(() => {
    if (!reports || reports.length === 0) return;
    
    const counts: Record<string, number> = {};
    
    for (const report of reports) {
      counts[report._id] = report.confirmationCount || 0;
    }
    
    setConfirmationCounts(counts);
  }, [reports]);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high": return "bg-red-500"
      case "medium": return "bg-orange-500"
      case "low": return "bg-yellow-500"
      default: return "bg-gray-500"
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "high": return "alert-circle"
      case "medium": return "warning"
      case "low": return "information-circle"
      default: return "information-circle"
    }
  }

  const handleQuickReport = useCallback(() => {
    Alert.alert(
      "Signaler un problème de circulation",
      "Souhaitez-vous signaler un problème de circulation ?",
      [
        { text: "Annuler", style: "cancel" },
        { 
          text: "Oui, signaler", 
          onPress: () => router.push('/reports')
        }
      ]
    )
  }, [router])

  return (
    <ScrollView 
      className="flex-1 bg-gray-50" 
      // showsVerticalScrollIndicator={false}
      // refreshControl={
      //   <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
      // }
    >
      {/* Header amélioré avec statistiques utilisateur */}
      <View className="bg-blue-600 px-6 pt-8 pb-4 rounded-b-3xl shadow-xl mb-3">
        <View className="flex-row justify-between items-center mb-1">
          <View className="flex-1">
            <Text className="text-white text-3xl font-bold mb-1">Speero</Text>
            <Text className="text-blue-200 text-base">Traffic en temps réel • Conakry</Text>
          </View>
          <SignedIn>
          </SignedIn>
        </View>

        {/* Stats en temps réel - affichage en grille 2x2 */}
        <View className="flex-row flex-wrap gap-3 justify-between">
          {statsData.map((stat, index) => (
            <View key={index} className="items-center bg-blue-500 rounded-xl p-2" style={{ width: '48%' }}>
              <Ionicons name={stat.icon} size={20} color="white" />
              <Text className="text-white text-lg font-bold mt-1">{stat.value}</Text>
              <Text className="text-blue-200 text-xs text-center leading-3">{stat.title}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Actions rapides redessinées */}
      
      {/* <View className="px-6 -mt-7 max-h-60">
        <View className="bg-white rounded-2xl p-3 shadow-xl mb-3">
          <View className="flex-row items-center mb-1">
            <TrendingUp color="#3B82F6" size={18} />
            <Text className="text-gray-800 text-lg font-bold ml-2">Actions rapides</Text>
          </View>
          
          <View className="flex-row gap-4">
            <TouchableOpacity
              className="flex-1 bg-red-500 p-6 rounded-2xl items-center shadow-lg"
              onPress={() => router.push('/reports')}
            >
              <View className="bg-red-400 rounded-full p-3 mb-3">
                <AlertTriangle color="white" size={28} />
              </View>
              <Text className="text-white font-bold text-base">Signaler</Text>
              <Text className="text-red-100 text-sm mt-1">un problème</Text>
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
      </View> */}

      {/* État du trafic en temps réel amélioré */}
      <View className="p-2">
        {/* <View className="bg-white rounded-2xl p-4 shadow-xl"> */}
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center">
              <Clock color="#3B82F6" size={24} />
              <Text className="text-gray-800 text-xl font-bold ml-2">Trafic en temps réel</Text>
            </View>
            <View className="bg-green-100 px-3 py-1 rounded-full">
              <Text className="text-green-700 text-xs font-semibold">● LIVE</Text>
            </View>
          </View>
          
          {!reports ? (
            <View className="items-center py-8">
              <View className="flex-row items-center">
                <Activity color="#3B82F6" size={20} />
                <Text className="text-gray-500 ml-2">Chargement des signalements...</Text>
              </View>
            </View>
          ) : reports.length === 0 ? (
            <View className="items-center py-8">
              <CheckCircle color="#10B981" size={48} />
              <Text className="text-gray-500 text-lg font-medium mt-3">
                Aucun signalement actif
              </Text>
              {/* <Text className="text-gray-400 text-center mt-2">
                {reports.rts > 0 
                  ? "Circulation fluide dans la région"
                  : "Soyez le premier à signaler un problème de circulation"}
              </Text> */}
              {reports.length === 0 && (
                <TouchableOpacity
                  className="bg-blue-500 px-6 py-3 rounded-xl mt-4"
                  onPress={() => router.push('/reports')}
                >
                  <Text className="text-white font-bold">Créer le premier signalement</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            reports.length > 3 ? (
              <ScrollView style={{ maxHeight: 400 }} nestedScrollEnabled={true}>
                {[...reports].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map((traffic) => (
                  <TouchableOpacity 
                    key={traffic._id} 
                    className="border border-gray-100 rounded-xl p-4 mb-3 bg-gray-50"
                    onPress={() => router.push({
                      pathname: '/report-detail',
                      params: {
                        reportId: traffic._id,
                        latitude: traffic.latitude,
                        longitude: traffic.longitude,
                        title: traffic.title,
                        description: traffic.description,
                        severity: traffic.severity,
                      }
                    })}
                  >
                  <View className="flex-row justify-between items-start">
                      <View className="flex-1 mr-4">
                        <Text className="text-gray-800 font-bold text-base mb-2">
                          {traffic.title || 'Signalement'}
                        </Text>
                        <View className="flex-row items-center">
                          <View className={`${getSeverityColor(traffic.severity)} px-3 py-1 rounded-full flex-row items-center`}>
                            <Ionicons 
                              name={getSeverityIcon(traffic.severity) as any} 
                              size={12} 
                              color="white" 
                            />
                            <Text className="text-white text-xs font-bold ml-1">
                              {traffic.severity || 'medium'}
                            </Text>
                          </View>
                          <Text className="text-gray-500 text-sm ml-3">
                            {traffic.created_at || 'Récent'}
                          </Text>
                        </View>
                        {/* Informations additionnelles de la base de données */}
                        <View className="flex-row items-center mt-2">
                          <View className="bg-gray-200 px-2 py-1 rounded-full mr-2">
                            <Text className="text-gray-600 text-xs">
                              {traffic.status === 'pending' ? 'En attente' : 
                              //  traffic.status === '' ? 'Confirmé' : 
                               traffic.status === 'resolved' ? 'Résolu' : 'En cours'}
                            </Text>
                          </View>
                          {(traffic.latitude && typeof traffic.latitude === 'number' && traffic.longitude && typeof traffic.longitude === 'number') && (
                            <Text className="text-gray-400 text-xs">
                              📍 {traffic.latitude.toFixed(3)}, {traffic.longitude.toFixed(3)}
                            </Text>
                          )}
                        </View>
                      </View>
                      <View className="items-center bg-blue-50 rounded-lg px-3 py-2">
                        <Users color="#3B82F6" size={16} />
                        <Text className="text-blue-600 text-sm font-bold mt-1">
                          {confirmationCounts[traffic._id] || 0}
                        </Text>
                        <Text className="text-blue-400 text-xs">conf.</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : (
              [...reports].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map((traffic) => (
                <TouchableOpacity 
                  key={traffic._id} 
                  className="border border-gray-100 rounded-xl p-4 mb-3 bg-gray-50"
                  onPress={() => router.push({
                    pathname: '/report-detail',
                    params: {
                      reportId: traffic._id,
                      latitude: traffic.latitude,
                      longitude: traffic.longitude,
                      title: traffic.title,
                      description: traffic.description,
                      severity: traffic.severity,
                    }
                  })}
                >
                  <View className="flex-row justify-between items-start">
                    <View className="flex-1 mr-4">
                      <Text className="text-gray-800 font-bold text-base mb-2">
                        {traffic.title || 'Signalement'}
                      </Text>
                      <View className="flex-row items-center">
                        <View className={`${getSeverityColor(traffic.severity)} px-3 py-1 rounded-full flex-row items-center`}>
                          <Ionicons 
                            name={getSeverityIcon(traffic.severity) as any} 
                            size={12} 
                            color="white" 
                          />
                          <Text className="text-white text-xs font-bold ml-1">
                            {traffic.severity || 'medium'}
                          </Text>
                        </View>
                        <Text className="text-gray-500 text-sm ml-3">
                          {traffic.created_at || 'Récent'}
                        </Text>
                      </View>
                      {/* Informations additionnelles de la base de données */}
                      <View className="flex-row items-center mt-2">
                        <View className="bg-gray-200 px-2 py-1 rounded-full mr-2">
                          <Text className="text-gray-600 text-xs">
                            {traffic.status === 'pending' ? 'En attente' : 
                            //  traffic.status === '' ? 'Confirmé' : 
                             traffic.status === 'resolved' ? 'Résolu' : 'En cours'}
                          </Text>
                        </View>
                        {(traffic.latitude && typeof traffic.latitude === 'number' && traffic.longitude && typeof traffic.longitude === 'number') && (
                          <Text className="text-gray-400 text-xs">
                            📍 {traffic.latitude.toFixed(3)}, {traffic.longitude.toFixed(3)}
                          </Text>
                        )}
                      </View>
                    </View>
                    <View className="items-center bg-blue-50 rounded-lg px-3 py-2">
                      <Users color="#3B82F6" size={16} />
                      <Text className="text-blue-600 text-sm font-bold mt-1">
                        {confirmationCounts[traffic._id] || 0}
                      </Text>
                      <Text className="text-blue-400 text-xs">conf.</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )
          )}
          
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
      {/* </View> */}


      

      {/* Padding bottom pour la navigation */}
      <View className="h-6" />
    </ScrollView>
  )
}
