import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CloudCreateReportForm from '../../src/components/CloudCreateReportForm';
import Card from '../../src/components/UI/Card';
import { getCategoryDisplayName } from '../../src/utils/categoryUtils';
import { formatDate } from '../../src/utils/dateUtils';

export default function Reports() {
  const { isSignedIn } = useAuth()
  const { user } = useUser();
  const router = useRouter();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const categories = useQuery(api.categories.getCategories, isSignedIn ? {}: undefined);
  const reports = useQuery(api.report.GetReportsByUser, isSignedIn ? {}: undefined)

  const handleReportCreated = async (reportId: string) => {
    setShowCreateForm(false);
    Alert.alert(
      'Succès',
      'Votre signalement a été créé avec succès !',
      [{ text: 'OK' }]
    );
  };

  if (!isSignedIn) {
    return (
      <SafeAreaView className="flex-1 bg-gradient-to-b from-red-50 to-white justify-center items-center px-6" edges={['bottom', 'left', 'right']}>
        <View className="items-center">
          <View className="w-20 h-20 bg-red-100 rounded-full items-center justify-center mb-6">
            <Text className="text-4xl">📝</Text>
          </View>
          <Text className="text-2xl font-bold text-gray-900 mb-2 text-center">Connexion requise</Text>
          <Text className="text-gray-600 text-center text-base mb-8 leading-6">Veuillez vous connecter pour créer et consulter vos signalements de circulation</Text>
          <TouchableOpacity
            className="bg-red-600 px-8 py-4 rounded-xl w-full items-center shadow-lg"
            onPress={() => router.push('/sign-in')}
          >
            <Text className="text-white font-bold text-lg">Se connecter</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="mt-4 px-8 py-3 rounded-xl border-2 border-red-200 w-full items-center"
            onPress={() => router.push('/')}
          >
            <Text className="text-red-600 font-semibold text-base">Retour à l'accueil</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const getCategoriesName = (id: Id<'report_categories'>) => {
    const cate = categories?.find(cat => cat.value === id) || null
    if(!cate) return id
    return cate.label
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#F59E0B';
      case 'in_progress': return '#3B82F6';
      case 'resolved': return '#10B981';
      case 'rejected': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'En attente';
      case 'in_progress': return 'En cours';
      case 'resolved': return 'Résolu';
      case 'rejected': return 'Rejeté';
      default: return status;
    }
  };

  const getPriorityIcon = (severity: string) => {
    switch (severity) {
      case 'low': return '🟢';
      case 'medium': return '🟡';
      case 'high': return '🟠';
      case 'critical': return '🔴';
      default: return '⚪';
    }
  };

  if (showCreateForm) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50" edges={['bottom', 'left', 'right']}>
        <View className="bg-blue-600 px-6 pt-8 pb-6">
          <View className="flex-row items-center mb-4">
            <TouchableOpacity
              onPress={() => setShowCreateForm(false)}
              className="mr-4 p-2 rounded-full bg-blue-500"
            >
              <Ionicons name="arrow-back" size={20} color="white" />
            </TouchableOpacity>
            <View className="flex-1">
              <Text className="text-white text-2xl font-bold">
                Nouveau signalement
              </Text>
            </View>
          </View>
        </View>
        <CloudCreateReportForm
          onSuccess={handleReportCreated}
          onCancel={() => setShowCreateForm(false)}
          categories={categories ?? []}
        />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center px-6" edges={['bottom', 'left', 'right']}>
        <View className="bg-white rounded-2xl p-8 shadow-lg items-center w-full">
          <Ionicons name="warning-outline" size={80} color="#9CA3AF" />
          <Text className="text-gray-800 text-2xl font-bold mb-2 mt-4">
            Connexion requise
          </Text>
          <Text className="text-gray-600 text-center mb-6 leading-6">
            Connectez-vous pour créer et gérer vos signalements
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header avec indicateur de sync */}
        <View className="bg-blue-600 px-6 pt-16 pb-6">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-1">
              <Text className="text-white text-2xl font-bold mb-2">Signalements</Text>
              <Text className="text-blue-100 text-sm leading-5">
                Contribuez à informer sur l'état de la circulation
              </Text>
            </View>
          </View>
        </View>

        {/* Statistiques */}
        {/* <View className="px-6 -mt-2 mb-6">
          <Card className="p-4">
            <Text className="text-lg font-bold text-gray-900 mb-4">
              Vos contributions
            </Text>
            <View className="flex-row justify-around">
              <View className="items-center">
                <Text className="text-2xl font-bold text-blue-600">
                  {reports.length}
                </Text>
                <Text className="text-sm text-gray-600">Total</Text>
              </View>
              <View className="items-center">
                <Text className="text-2xl font-bold text-green-600">
                  {reports.filter(r => r.status === 'resolved').length}
                </Text>
                <Text className="text-sm text-gray-600">Résolus</Text>
              </View>
              <View className="items-center">
                <Text className="text-2xl font-bold text-yellow-600">
                  {reports.filter(r => r.status === 'pending').length}
                </Text>
                <Text className="text-sm text-gray-600">En cours</Text>
              </View>
            </View>
          </Card>
        </View> */}

        {/* Bouton créer signalement */}
        <View className="px-6 my-6">
          <TouchableOpacity
            onPress={() => setShowCreateForm(true)}
            className="bg-blue-600 rounded-2xl p-4 shadow-lg flex-row items-center justify-center"
          >
            <Ionicons name="add-circle-outline" size={24} color="white" />
            <Text className="text-white text-lg font-semibold ml-3">
              Nouveau signalement
            </Text>
          </TouchableOpacity>
        </View>

        {/* Liste des signalements */}
        <View className="px-3">
  <Text className="text-lg font-bold text-gray-900 mb-4">
    Mes signalements récents
  </Text>

  {!reports ? (
    <Card className="p-6 items-center shadow-lg rounded-lg">
      <Text className="text-gray-500">Chargement...</Text>
    </Card>
  ) : reports.length === 0 ? (
    <Card className="p-6 items-center shadow-lg rounded-lg">
      <Ionicons name="document-outline" size={48} color="#9CA3AF" />
      <Text className="text-gray-500 text-lg font-medium mt-3">
        Aucun signalement
      </Text>
      <Text className="text-gray-400 text-center mt-2">
        Créez votre premier signalement pour contribuer à la sécurité routière
      </Text>
    </Card>
  ) : (
    <View className="space-y-3 gap-3">
      {reports.map((report: any) => (
        <Card key={report._id} className="p-4 shadow-sm rounded-lg border border-gray-200">
          <View className="flex-row items-start justify-between mb-3">
            <View className="flex-1">
              <Text className="text-gray-900 font-semibold text-base mb-1">
                {getCategoriesName(report.category_id as Id<'report_categories'>)}
              </Text>
              <Text className="text-gray-600 text-sm">
                Signalement • 0 confirmations
              </Text>
            </View>
            <View className="flex-row items-center ml-3">
              <Text className="text-sm mr-2">
                {getPriorityIcon('medium')}
              </Text>
              <View 
                className="px-3 py-1 rounded-full"
                style={{ backgroundColor: getStatusColor(report.status) + '20' }}
              >
                <Text 
                  className="text-xs font-semibold"
                  style={{ color: getStatusColor(report.status) }}
                >
                  {getStatusLabel(report.status)}
                </Text>
              </View>
            </View>
          </View>

          <Text className="text-gray-700 text-sm mb-3" numberOfLines={2}>
            {report.description}
          </Text>

          <View className="flex-row items-center justify-between">
            <Text className="text-gray-500 text-xs">
              {formatDate(report.created_at, 'short')}
            </Text>
            <TouchableOpacity
              onPress={() => {
                Alert.alert(
                  'Détails du signalement',
                  `ID: ${report._id}\nStatut: ${getStatusLabel(report.status)}\nCatégorie: ${getCategoryDisplayName(report.category_id)}\nCréé le: ${formatDate(report.created_at, 'datetime')}\nConfirmations: 2 \n\nDescription:\n${report.description}`
                );
              }}
              className="flex-row items-center"
            >
              <Text className="text-blue-600 text-xs mr-1">Voir plus</Text>
              <Ionicons name="chevron-forward" size={12} color="#3B82F6" />
            </TouchableOpacity>
          </View>
        </Card>
      ))}
    </View>
  )}
</View>

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
}
