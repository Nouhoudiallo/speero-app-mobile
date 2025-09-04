/**
 * Composant de démonstration pour les signalements 100% Cloud
 * Plus de stockage local - tout passe par Supabase
 */
import React from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { useCloudReports, useCloudUserStats } from '../hooks/useCloudReports';

const CloudReportsDemo = () => {
  const {
    reports,
    loading,
    error,
    refreshing,
    refresh,
    createReport,
    confirmReport,
    deleteReport,
    clearError
  } = useCloudReports({
    limit: 20
  });

  const {
    stats,
    loading: statsLoading
  } = useCloudUserStats();

  /**
   * Créer un signalement de test
   */
  const handleCreateTestReport = async () => {
    const testReport = {
      title: 'Test Cloud - ' + new Date().toLocaleTimeString(),
      description: 'Signalement de test créé directement dans Supabase sans stockage local',
      category_id: '1', // Ajustez selon vos catégories
      latitude: 48.8566,
      longitude: 2.3522,
      severity: 'medium' as const
    };

    const success = await createReport(testReport);
    
    if (success) {
      Alert.alert('Succès', 'Signalement créé dans le cloud !');
    } else {
      Alert.alert('Erreur', 'Impossible de créer le signalement');
    }
  };

  /**
   * Confirmer un signalement
   */
  const handleConfirmReport = async (reportId: string, reportTitle: string) => {
    Alert.alert(
      'Confirmer le signalement',
      `Voulez-vous confirmer "${reportTitle}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: async () => {
            const success = await confirmReport(reportId);
            if (success) {
              Alert.alert('Succès', 'Signalement confirmé !');
            } else {
              Alert.alert('Erreur', 'Impossible de confirmer le signalement');
            }
          }
        }
      ]
    );
  };

  /**
   * Supprimer un signalement
   */
  const handleDeleteReport = async (reportId: string, reportTitle: string) => {
    Alert.alert(
      'Supprimer le signalement',
      `Voulez-vous supprimer "${reportTitle}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteReport(reportId);
            if (success) {
              Alert.alert('Succès', 'Signalement supprimé !');
            } else {
              Alert.alert('Erreur', 'Impossible de supprimer le signalement');
            }
          }
        }
      ]
    );
  };

  // Afficher les erreurs
  if (error) {
    Alert.alert('Erreur', error, [
      { text: 'OK', onPress: clearError }
    ]);
  }

  const ReportCard = ({ report }: { report: any }) => (
    <View className="bg-white p-4 mx-4 my-2 rounded-lg shadow-sm border border-gray-200">
      <View className="flex-row items-start justify-between mb-2">
        <Text className="text-lg font-semibold text-gray-900 flex-1">
          {report.title}
        </Text>
        
        {/* Statut de confirmation */}
        <View className={`px-2 py-1 rounded-full ${report.is_confirmed_by_user ? 'bg-green-100' : 'bg-gray-100'}`}>
          <Text className={`text-xs font-medium ${report.is_confirmed_by_user ? 'text-green-800' : 'text-gray-600'}`}>
            {report.is_confirmed_by_user ? '✅ Confirmé' : '⏳ Attente'}
          </Text>
        </View>
      </View>

      <Text className="text-gray-600 mb-2" numberOfLines={2}>
        {report.description}
      </Text>

      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-sm text-gray-500">
          {new Date(report.created_at).toLocaleDateString()}
        </Text>
        <View className="flex-row items-center">
          <Text className="text-sm text-blue-600 font-medium">
            {report.confirmation_count || 0} confirmation(s)
          </Text>
          <View className={`w-2 h-2 rounded-full ml-2 ${
            report.severity === 'critical' ? 'bg-red-500' :
            report.severity === 'high' ? 'bg-orange-500' :
            report.severity === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
          }`} />
        </View>
      </View>

      <View className="flex-row justify-between">
        <TouchableOpacity
          onPress={() => handleConfirmReport(report.id, report.title)}
          disabled={report.is_confirmed_by_user}
          className={`flex-1 mr-2 py-2 px-4 rounded-lg ${
            report.is_confirmed_by_user 
              ? 'bg-gray-100' 
              : 'bg-blue-600'
          }`}
        >
          <Text className={`text-center font-medium ${
            report.is_confirmed_by_user 
              ? 'text-gray-500' 
              : 'text-white'
          }`}>
            {report.is_confirmed_by_user ? 'Déjà confirmé' : 'Confirmer'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleDeleteReport(report.id, report.title)}
          className="py-2 px-4 bg-red-100 rounded-lg"
        >
          <Text className="text-red-600 font-medium text-center">Supprimer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-gray-50">
      {/* En-tête avec statistiques */}
      <View className="bg-white p-4 border-b border-gray-200">
        <Text className="text-2xl font-bold text-gray-900 mb-3">
          ☁️ Signalements Cloud
        </Text>
        
        {statsLoading ? (
          <ActivityIndicator size="small" />
        ) : (
          <View className="flex-row justify-around">
            <View className="items-center">
              <Text className="text-lg font-bold text-blue-600">
                {stats.totalReports}
              </Text>
              <Text className="text-sm text-gray-600">Mes signalements</Text>
            </View>
            <View className="items-center">
              <Text className="text-lg font-bold text-green-600">
                {stats.totalConfirmations}
              </Text>
              <Text className="text-sm text-gray-600">Confirmations</Text>
            </View>
            <View className="items-center">
              <Text className="text-lg font-bold text-purple-600">
                {stats.recentReports}
              </Text>
              <Text className="text-sm text-gray-600">Cette semaine</Text>
            </View>
          </View>
        )}
      </View>

      {/* Boutons d'action */}
      <View className="bg-white p-4 border-b border-gray-200">
        <TouchableOpacity
          onPress={handleCreateTestReport}
          className="bg-blue-600 py-3 px-6 rounded-lg mb-2"
        >
          <Text className="text-white font-semibold text-center">
            ➕ Créer un signalement test
          </Text>
        </TouchableOpacity>
        
        <Text className="text-xs text-gray-500 text-center">
          Tout est stocké directement dans Supabase - Aucun stockage local
        </Text>
      </View>

      {/* Liste des signalements */}
      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
          />
        }
      >
        {loading ? (
          <View className="flex-1 justify-center items-center py-8">
            <ActivityIndicator size="large" color="#3B82F6" />
            <Text className="text-gray-500 mt-2">Chargement depuis le cloud...</Text>
          </View>
        ) : reports.length === 0 ? (
          <View className="flex-1 justify-center items-center py-8">
            <Text className="text-gray-500 text-center">
              Aucun signalement trouvé.{'\n'}
              Créez-en un pour commencer !
            </Text>
          </View>
        ) : (
          <View className="py-2">
            {reports.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Indicateur de statut */}
      <View className="bg-green-50 p-2 border-t border-green-200">
        <Text className="text-green-800 text-xs text-center font-medium">
          🌐 Mode Cloud Actif - Aucune synchronisation nécessaire
        </Text>
      </View>
    </View>
  );
};

export default CloudReportsDemo;
