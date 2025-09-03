import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { CreateReportForm } from '../../src/components/CreateReportForm';
import Card from '../../src/components/UI/Card';
import { useCreateReport, useUserReports } from '../../src/hooks/useReportsNew';
import { useUserSync } from '../../src/hooks/useUserSyncNew';
import { formatDate } from '../../src/utils/dateUtils';
import { getSafeAreaStyle } from '../../src/utils/platformUtils';

export default function Reports() {
  const router = useRouter();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const { reports, isLoading, refetch } = useUserReports();
  const { user: dbUser, isAuthenticated } = useUserSync();
  const { createReport } = useCreateReport();

  const handleReportCreated = async (reportId: number) => {
    setShowCreateForm(false);
    
    // Force le rafraîchissement des données
    try {
      await refetch();
      
      // Attendre un peu pour s'assurer que les données sont chargées
      setTimeout(() => {
        Alert.alert(
          'Signalement créé avec succès !',
          'Votre signalement est maintenant visible dans vos signalements récents.',
          [{ text: 'OK' }]
        );
      }, 500);
    } catch (error) {
      console.error('Error refreshing reports:', error);
      Alert.alert(
        'Signalement créé',
        'Votre signalement a été enregistré. Actualisez la page pour le voir.',
        [{ text: 'OK' }]
      );
    }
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
      <SafeAreaView className="flex-1 bg-gray-50" style={getSafeAreaStyle()}>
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
        <CreateReportForm
          onReportCreated={handleReportCreated}
          onCancel={() => setShowCreateForm(false)}
        />
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center px-6" style={getSafeAreaStyle()}>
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
    <SafeAreaView className="flex-1 bg-gray-50" style={getSafeAreaStyle()}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header simplifié */}
        <View className="bg-blue-600 px-6 pt-8 pb-6">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-1">
              <Text className="text-white text-2xl font-bold mb-1">Signalements</Text>
              <Text className="text-blue-200">
                Contribuez à améliorer la sécurité routière
              </Text>
            </View>
            <TouchableOpacity
              onPress={refetch}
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
                <Text className="text-sm text-gray-600">En attente</Text>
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

          {isLoading ? (
            <Card className="p-6 items-center">
              <Text className="text-gray-500">Chargement...</Text>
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
                        {report.title}
                      </Text>
                      <Text className="text-gray-600 text-sm">
                        Catégorie #{report.categoryId} • {report.severity}
                      </Text>
                    </View>
                    <View className="flex-row items-center ml-3">
                      <Text className="text-sm mr-2">
                        {getPriorityIcon(report.severity || 'medium')}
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
                      {formatDate(report.createdAt, 'short')}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        Alert.alert(
                          'Détails du signalement',
                          `ID: ${report.id}\nStatut: ${getStatusLabel(report.status)}\nSévérité: ${report.severity}\nCréé le: ${formatDate(report.createdAt, 'datetime')}\n\nDescription:\n${report.description}`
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
