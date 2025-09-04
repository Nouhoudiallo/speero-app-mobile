/**
 * Formulaire de création de signalement 100% Cloud
 * Remplace CreateReportFormSimple
 */
import { useUser } from '@clerk/clerk-expo';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { CloudReportService } from '../services/cloudReportService';
import { CrossPlatformPicker } from './CrossPlatformPicker';
import { LocationSelector } from './LocationSelector';

interface CloudCreateReportFormProps {
  onSuccess?: (reportId: string) => void;
  onCancel?: () => void;
}

const CloudCreateReportForm: React.FC<CloudCreateReportFormProps> = ({
  onSuccess,
  onCancel
}) => {
  const { user } = useUser();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [creating, setCreating] = useState(false);
  const [showLocationSelector, setShowLocationSelector] = useState(false);

  const categories = [
    { id: '1', name: 'Infrastructure' },
    { id: '2', name: 'Sécurité' },
    { id: '3', name: 'Environnement' },
    { id: '4', name: 'Transport' },
    { id: '5', name: 'Services publics' }
  ];

  const severityOptions = [
    { value: 'low', label: 'Faible', color: 'bg-green-100 text-green-800' },
    { value: 'medium', label: 'Moyenne', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'high', label: 'Élevée', color: 'bg-orange-100 text-orange-800' },
    { value: 'critical', label: 'Critique', color: 'bg-red-100 text-red-800' }
  ];

  /**
   * Valider le formulaire
   */
  const validateForm = (): boolean => {
    if (!title.trim()) {
      Alert.alert('Erreur', 'Le titre est requis');
      return false;
    }

    if (!description.trim()) {
      Alert.alert('Erreur', 'La description est requise');
      return false;
    }

    if (!categoryId) {
      Alert.alert('Erreur', 'Veuillez sélectionner une catégorie');
      return false;
    }

    if (!location) {
      Alert.alert('Erreur', 'Veuillez sélectionner une localisation');
      return false;
    }

    if (!user?.id) {
      Alert.alert('Erreur', 'Vous devez être connecté pour créer un signalement');
      return false;
    }

    return true;
  };

  /**
   * Gérer la soumission du formulaire
   */
  const handleSubmit = async () => {
    if (!validateForm()) return;

    setCreating(true);

    try {
      const newReport = await CloudReportService.createReport({
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId,
        latitude: location!.latitude,
        longitude: location!.longitude,
        severity
      }, user!.id);

      if (newReport) {
        Alert.alert(
          'Succès',
          'Signalement créé avec succès dans le cloud !',
          [
            {
              text: 'OK',
              onPress: () => {
                // Réinitialiser le formulaire
                setTitle('');
                setDescription('');
                setCategoryId('');
                setSeverity('medium');
                setLocation(null);
                
                // Callback de succès
                onSuccess?.(newReport.id);
              }
            }
          ]
        );
      } else {
        throw new Error('Impossible de créer le signalement');
      }
    } catch (error) {
      console.error('Erreur création signalement:', error);
      Alert.alert(
        'Erreur',
        'Impossible de créer le signalement. Vérifiez votre connexion et réessayez.',
        [{ text: 'OK' }]
      );
    } finally {
      setCreating(false);
    }
  };

  /**
   * Sélectionner la localisation
   */
  const handleLocationSelect = (selectedLocation: { latitude: number; longitude: number }) => {
    setLocation(selectedLocation);
    setShowLocationSelector(false);
  };

  return (
    <ScrollView className="flex-1 bg-white p-6">
      <View className="mb-6">
        <Text className="text-2xl font-bold text-gray-900 mb-2">
          Nouveau Signalement
        </Text>
        <Text className="text-gray-600">
          Créer un signalement directement dans le cloud
        </Text>
      </View>

      {/* Titre */}
      <View className="mb-4">
        <Text className="text-sm font-medium text-gray-700 mb-2">
          Titre *
        </Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Ex: Nid de poule sur la route principale"
          className="border border-gray-300 rounded-lg px-3 py-3 text-gray-900"
          multiline={false}
          maxLength={100}
        />
      </View>

      {/* Description */}
      <View className="mb-4">
        <Text className="text-sm font-medium text-gray-700 mb-2">
          Description *
        </Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Décrivez le problème en détail..."
          className="border border-gray-300 rounded-lg px-3 py-3 text-gray-900"
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          maxLength={500}
        />
        <Text className="text-xs text-gray-500 mt-1">
          {description.length}/500 caractères
        </Text>
      </View>

      {/* Catégorie */}
      <View className="mb-4">
        <Text className="text-sm font-medium text-gray-700 mb-2">
          Catégorie *
        </Text>
        <CrossPlatformPicker
          selectedValue={categoryId}
          onValueChange={setCategoryId}
          options={categories.map(cat => ({ label: cat.name, value: cat.id }))}
          placeholder="Sélectionner une catégorie"
        />
      </View>

      {/* Sévérité */}
      <View className="mb-4">
        <Text className="text-sm font-medium text-gray-700 mb-2">
          Sévérité
        </Text>
        <CrossPlatformPicker
          selectedValue={severity}
          onValueChange={(value) => setSeverity(value as any)}
          options={severityOptions.map(option => ({ 
            label: option.label, 
            value: option.value 
          }))}
          placeholder="Sélectionner la sévérité"
        />
      </View>

      {/* Localisation */}
      <View className="mb-6">
        <Text className="text-sm font-medium text-gray-700 mb-2">
          Localisation *
        </Text>
        
        {location ? (
          <View className="bg-green-50 border border-green-200 rounded-lg p-3">
            <Text className="text-green-800 font-medium">
              📍 Position sélectionnée
            </Text>
            <Text className="text-green-600 text-sm">
              Lat: {location.latitude.toFixed(6)}, Lng: {location.longitude.toFixed(6)}
            </Text>
            <TouchableOpacity 
              onPress={() => setShowLocationSelector(true)}
              className="mt-2"
            >
              <Text className="text-blue-600 text-sm">Modifier la position</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={() => setShowLocationSelector(true)}
            className="border border-gray-300 rounded-lg p-3 bg-gray-50"
          >
            <Text className="text-gray-600 text-center">
              📍 Sélectionner une position sur la carte
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Boutons d'action */}
      <View className="flex-row space-x-3">
        {onCancel && (
          <TouchableOpacity
            onPress={onCancel}
            className="flex-1 bg-gray-100 rounded-lg py-3 px-4"
            disabled={creating}
          >
            <Text className="text-gray-700 font-medium text-center">
              Annuler
            </Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          onPress={handleSubmit}
          className={`flex-1 rounded-lg py-3 px-4 ${
            creating ? 'bg-blue-300' : 'bg-blue-600'
          }`}
          disabled={creating}
        >
          {creating ? (
            <View className="flex-row items-center justify-center">
              <ActivityIndicator color="white" size="small" />
              <Text className="text-white font-medium ml-2">Création...</Text>
            </View>
          ) : (
            <Text className="text-white font-medium text-center">
              Créer le signalement
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Sélecteur de localisation modal */}
      {showLocationSelector && (
        <LocationSelector
          visible={showLocationSelector}
          onClose={() => setShowLocationSelector(false)}
          onLocationSelected={handleLocationSelect}
          initialLocation={location || undefined}
        />
      )}
    </ScrollView>
  );
};

export default CloudCreateReportForm;
