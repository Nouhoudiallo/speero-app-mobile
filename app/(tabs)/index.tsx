import { SignedIn, SignedOut, useUser } from '@clerk/clerk-expo'
import { Ionicons } from '@expo/vector-icons'
import { Link, useRouter } from 'expo-router'
import { Activity, AlertTriangle, CheckCircle, Clock, MapPin, TrendingUp, Users } from 'lucide-react-native'
import { useMemo } from 'react'
import { Alert, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { useAllCloudReports } from '../../src/hooks/useCloudReports'
import { useReportsWithCache, useUserStatsWithCache } from '../../src/hooks/useSmartCache'
import { formatRelativeTime } from '../../src/utils/dateUtils'

export default function Page() {
  const { user } = useUser()
  const router = useRouter()

  // Utiliser le store centralisé avec cache intelligent - SIGNALEMENTS DE L'UTILISATEUR
  const { 
    reports: userReports, 
    isLoading: isUserReportsLoading, 
    isRefreshing: isUserReportsRefreshing, 
    hasData: hasUserData, 
    refresh: refreshUserReports 
  } = useReportsWithCache();
  
  // Hook pour récupérer TOUS les signalements récents pour la section "Trafic en temps réel"
  const {
    reports: allReports,
    loading: isAllReportsLoading,
    refreshing: isAllReportsRefreshing,
    refresh: refreshAllReports
  } = useAllCloudReports({ limit: 10, status: 'pending' });
  
  // Statistiques utilisateur depuis le store
  const {
    stats: userStats,
    isStatsLoading,
  } = useUserStatsWithCache();

  // Calculer les statistiques DE L'UTILISATEUR depuis ses signalements
  const userGlobalStats = useMemo(() => {
    if (!userReports.length) {
      return {
        activeReports: 0,
        totalConfirmations: 0,
        resolvedReports: 0,
        totalReports: 0,
      };
    }

    console.log('📊 Calcul des stats utilisateur:', userReports.length, 'signalements');

    // Calculer les statistiques en incluant seulement les signalements de l'utilisateur
    const activeReports = userReports.filter(r => 
      r.status === 'active' || r.status === 'pending' || r.status === 'confirmed' || (r.isLocal && !r.status)
    ).length;
    
    const resolvedReports = userReports.filter(r => r.status === 'resolved').length;
    const totalConfirmations = userReports.reduce((sum, r) => sum + r.confirmations, 0);
    
    console.log(`📈 Stats utilisateur: ${activeReports} actifs, ${resolvedReports} résolus, ${totalConfirmations} confirmations`);

    return {
      activeReports,
      totalConfirmations,
      resolvedReports,
      totalReports: userReports.length,
    };
  }, [userReports]);

  // Filtrer les signalements récents GLOBAUX pour la page d'accueil
  const recentTraffic = useMemo(() => {
    if (!allReports.length) return [];

    console.log('🔍 Filtrage des signalements globaux pour la page d\'accueil:', allReports.length);
    
    // Prendre les 5 signalements les plus récents et actifs de TOUS les utilisateurs
    const filtered = allReports
      .filter(report => {
        // Inclure les signalements actifs, pending OU confirmés
        const isActive = report.status === 'pending' || report.status === 'confirmed';
        
        console.log(`📋 Signalement global ${report.id}: status=${report.status}, inclus=${isActive}`);
        
        return isActive;
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5)
      .map(report => ({
        id: report.id,
        location: report.title || report.description || `Signalement ${report.category_id}`,
        severity: "Moyen", // Par défaut, adaptable selon vos besoins
        time: formatRelativeTime(report.created_at),
        reports: report.confirmation_count || 0,
        status: report.status,
        type: report.category_id,
        coordinates: {
          latitude: report.latitude,
          longitude: report.longitude
        }
      }));

    console.log(`✅ ${filtered.length} signalements globaux filtrés pour affichage`);
    return filtered;
  }, [allReports]);

  // Statistiques dynamiques basées sur les statistiques DE L'UTILISATEUR
  const trafficStats = useMemo(() => {
    if (isUserReportsLoading && !hasUserData) {
      return [
        { label: "Chargement...", value: "...", icon: "hourglass", color: "bg-gray-500" },
        { label: "Chargement...", value: "...", icon: "hourglass", color: "bg-gray-500" },
        { label: "Chargement...", value: "...", icon: "hourglass", color: "bg-gray-500" },
        { label: "Chargement...", value: "...", icon: "hourglass", color: "bg-gray-500" },
      ];
    }

    // Calculer les zones uniques approximatives basées sur les signalements actifs DE L'UTILISATEUR
    const estimatedZones = Math.max(Math.floor(userGlobalStats.activeReports / 3), 1);

    return [
      { 
        label: "Mes signalements actifs", 
        value: userGlobalStats.activeReports.toString(), 
        icon: "warning",
        color: "bg-red-500"
      },
      { 
        label: "Mes zones surveillées", 
        value: estimatedZones.toString(), 
        icon: "map",
        color: "bg-blue-500"
      },
      { 
        label: "Mes confirmations", 
        value: (userStats?.totalConfirmations || 0).toString(), 
        icon: "checkmark-circle",
        color: "bg-green-500"
      },
      { 
        label: "Mes résolus", 
        value: userGlobalStats.resolvedReports.toString(), 
        icon: "checkmark-done",
        color: "bg-purple-500"
      },
    ];
  }, [userGlobalStats, isUserReportsLoading, hasUserData, userStats]);

  // Fonction de refresh combinée
  const handleRefresh = async () => {
    await Promise.all([
      refreshUserReports(),
      refreshAllReports()
    ]);
  };

  const isRefreshing = isUserReportsRefreshing || isAllReportsRefreshing;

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
  }

  return (
    <ScrollView 
      className="flex-1 bg-gray-50" 
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Header amélioré avec statistiques utilisateur */}
      <View className="bg-blue-600 px-6 pt-12 pb-8 rounded-b-3xl shadow-xl">
        <View className="flex-row justify-between items-center mb-6">
          <View className="flex-1">
            <Text className="text-white text-3xl font-bold mb-1">Speero</Text>
            <Text className="text-blue-200 text-base">Traffic en temps réel • Conakry</Text>
          </View>
          <SignedIn>
            <View className="items-end bg-blue-500 rounded-2xl p-3">
              <View className="flex-row items-center mb-1">
                <Ionicons name="person-circle" size={20} color="#BFDBFE" />
                <Text className="text-blue-200 text-sm ml-2">Connecté</Text>
              </View>
              <Text className="text-white text-base font-semibold mb-2">
                {user?.firstName || 'Chauffeur'}
              </Text>
              {!isStatsLoading && userStats && (
                <View className="flex-row gap-2">
                  <View className="items-center">
                    <Text className="text-white text-lg font-bold">{userStats.totalReports || 0}</Text>
                    <Text className="text-blue-200 text-xs">Signalés</Text>
                  </View>
                  <View className="items-center">
                    <Text className="text-white text-lg font-bold">{userStats.totalConfirmations || 0}</Text>
                    <Text className="text-blue-200 text-xs">Confirmés</Text>
                  </View>
                </View>
              )}
            </View>
          </SignedIn>
        </View>

        {/* Stats en temps réel - affichage en grille 2x2 */}
        <View className="flex-row flex-wrap justify-between">
          {trafficStats.map((stat, index) => (
            <View key={index} className="items-center bg-blue-500 rounded-xl p-3 mb-2" style={{ width: '48%' }}>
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
          
          {isAllReportsLoading ? (
            <View className="items-center py-8">
              <View className="flex-row items-center">
                <Activity color="#3B82F6" size={20} />
                <Text className="text-gray-500 ml-2">Chargement des signalements...</Text>
              </View>
            </View>
          ) : recentTraffic.length === 0 ? (
            <View className="items-center py-8">
              <CheckCircle color="#10B981" size={48} />
              <Text className="text-gray-500 text-lg font-medium mt-3">
                Aucun signalement actif
              </Text>
              <Text className="text-gray-400 text-center mt-2">
                {userGlobalStats.totalReports > 0 
                  ? "Circulation fluide dans la région"
                  : "Soyez le premier à signaler un problème de circulation"}
              </Text>
              {userGlobalStats.totalReports === 0 && (
                <TouchableOpacity
                  className="bg-blue-500 px-6 py-3 rounded-xl mt-4"
                  onPress={() => router.push('/reports')}
                >
                  <Text className="text-white font-bold">Créer le premier signalement</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            recentTraffic.map((traffic: any, index: number) => (
              <TouchableOpacity 
                key={traffic.id} 
                className="border border-gray-100 rounded-xl p-4 mb-3 bg-gray-50"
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
                    {/* Informations additionnelles de la base de données */}
                    <View className="flex-row items-center mt-2">
                      <View className="bg-gray-200 px-2 py-1 rounded-full mr-2">
                        <Text className="text-gray-600 text-xs">
                          {traffic.status === 'pending' ? 'En attente' : 
                           traffic.status === 'confirmed' ? 'Confirmé' : 
                           traffic.status === 'resolved' ? 'Résolu' : 'En cours'}
                        </Text>
                      </View>
                      {traffic.coordinates && (
                        <Text className="text-gray-400 text-xs">
                          📍 {traffic.coordinates.latitude.toFixed(3)}, {traffic.coordinates.longitude.toFixed(3)}
                        </Text>
                      )}
                    </View>
                  </View>
                  <View className="items-center bg-blue-50 rounded-lg px-3 py-2">
                    <Users color="#3B82F6" size={16} />
                    <Text className="text-blue-600 text-sm font-bold mt-1">
                      {traffic.reports}
                    </Text>
                    <Text className="text-blue-400 text-xs">conf.</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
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
                Connectez-vous pour signaler les problèmes de circulation et aider les autres chauffeurs de Conakry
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
