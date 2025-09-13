import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CloudCreateReportForm from '../../src/components/CloudCreateReportForm';
import Card from '../../src/components/UI/Card';
import { useCloudReports } from '../../src/hooks/useCloudReports';
import { getCategoryDisplayName } from '../../src/utils/categoryUtils';
import { formatDate } from '../../src/utils/dateUtils';

export default function Reports() {
  const { user } = useUser();
  const router = useRouter();
  const [showCreateForm, setShowCreateForm] = useState(false);
  
  // Hook pour récupérer SEULEMENT les signalements de l'utilisateur connecté
  const { 
    reports, 
    loading: isLoading,
    refreshing: isRefreshing, 
    refresh,
    createReport
  } = useCloudReports(); // Sans le filtre allUsers = récupère seulement les signalements de l'utilisateur

  // Calculer hasData basé sur les reports
  const hasData = reports.length > 0;

  const handleReportCreated = async (reportId: string) => {
    setShowCreateForm(false);
    Alert.alert(
      'Succès',
      'Votre signalement a été créé avec succès !',
      [{ text: 'OK' }]
    );
    // Actualiser la liste des signalements
    refresh();
  };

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
        <View className="bg-blue-600 px-6 pt-8 pb-6">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-1">
              <Text className="text-white text-2xl font-bold mb-1">Signalements</Text>
              <Text className="text-blue-200">
                Contribuez à améliorer la sécurité routière
              </Text>
              {isRefreshing && (
                <View className="flex-row items-center mt-2">
                  <View className="w-2 h-2 bg-yellow-400 rounded-full mr-2 animate-pulse" />
                  <Text className="text-yellow-200 text-xs">
                    Synchronisation en cours...
                  </Text>
                </View>
              )}
            </View>
            <TouchableOpacity
              onPress={refresh}
              className="p-2 rounded-full bg-blue-500"
              disabled={isLoading}
            >
              <Ionicons name="refresh" size={20} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Statistiques */}
        <View className="px-6 -mt-2 mb-6">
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
        </View>

        {/* Bouton créer signalement */}
        <View className="px-6 mb-6">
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
        <View className="px-6">
          <Text className="text-lg font-bold text-gray-900 mb-4">
            Mes signalements récents
          </Text>

          {/* État de chargement intelligent */}
          {isLoading ? (
            <Card className="p-6 items-center">
              <Text className="text-gray-500">Chargement...</Text>
            </Card>
          ) : !hasData ? (
            <Card className="p-6 items-center">
              <Ionicons name="cloud-offline-outline" size={48} color="#9CA3AF" />
              <Text className="text-gray-500 text-lg font-medium mt-3">
                Données non disponibles
              </Text>
              <Text className="text-gray-400 text-center mt-2">
                Vérifiez votre connexion et réessayez
              </Text>
            </Card>
          ) : reports.length === 0 ? (
            <Card className="p-6 items-center">
              <Ionicons name="document-outline" size={48} color="#9CA3AF" />
              <Text className="text-gray-500 text-lg font-medium mt-3">
                Aucun signalement
              </Text>
              <Text className="text-gray-400 text-center mt-2">
                Créez votre premier signalement pour contribuer à la sécurité routière
              </Text>
            </Card>
          ) : (
            <View className="space-y-3">
              {reports.map((report) => (
                <Card key={report.id} className="p-4">
                  <View className="flex-row items-start justify-between mb-3">
                    <View className="flex-1">
                      <Text className="text-gray-900 font-semibold text-base mb-1">
                        {getCategoryDisplayName(report.category_id)}
                      </Text>
                      <Text className="text-gray-600 text-sm">
                        Signalement • {report.confirmation_count || 0} confirmations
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
                          `ID: ${report.id}\nStatut: ${getStatusLabel(report.status)}\nCatégorie: ${getCategoryDisplayName(report.category_id)}\nCréé le: ${formatDate(report.created_at, 'datetime')}\nConfirmations: ${report.confirmation_count || 0}\n\nDescription:\n${report.description}`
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
