import { Picker } from '@react-native-picker/picker';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useCreateReport, useReportCategories } from '../hooks/useReportsNew';
import { InlineMapSelector } from './InlineMapSelector';
import Button from './UI/Button';
import Card from './UI/Card';

interface CreateReportFormProps {
  onReportCreated?: (reportId: number) => void;
  onCancel?: () => void;
}

export const CreateReportForm: React.FC<CreateReportFormProps> = ({
  onReportCreated,
  onCancel
}) => {
  const { categories } = useReportCategories();
  const { createReport, isCreating, error } = useCreateReport();
  
  const [formData, setFormData] = useState({
    categoryId: 0,
    title: '',
    description: '',
    severity: 'medium' as 'low' | 'medium' | 'high' | 'critical',
  });

  // États pour la géolocalisation
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [manualLocation, setManualLocation] = useState<{ latitude: number; longitude: number; address?: string } | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [useCurrentLocation, setUseCurrentLocation] = useState(true);
  const [showMapSelector, setShowMapSelector] = useState(false);

  // Obtenir la position actuelle
  const getCurrentLocation = async () => {
    try {
      setIsLoadingLocation(true);
      setLocationError(null);
      
      // Demander la permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Permission de géolocalisation refusée');
        setUseCurrentLocation(false);
        return;
      }

      // Obtenir la position
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      
      setLocation(currentLocation);
      
      // Obtenir l'adresse si possible
      try {
        const reverseGeocode = await Location.reverseGeocodeAsync({
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
        });
        
        if (reverseGeocode.length > 0) {
          const address = reverseGeocode[0];
          const addressString = [
            address.name,
            address.street,
            address.district,
            address.city,
            address.region
          ].filter(Boolean).join(', ');
          
          console.log('Address found:', addressString);
        }
      } catch (geocodeError) {
        console.log('Geocoding failed, but location obtained');
      }
      
    } catch (err) {
      console.error('Error getting location:', err);
      setLocationError('Impossible d\'obtenir votre position');
      setUseCurrentLocation(false);
    } finally {
      setIsLoadingLocation(false);
    }
  };

  // Obtenir la position au montage du composant
  useEffect(() => {
    getCurrentLocation();
  }, []);

  const handleLocationSelected = (selectedLocation: { latitude: number; longitude: number; address?: string }) => {
    setManualLocation(selectedLocation);
    setUseCurrentLocation(false); // Désactiver l'utilisation de la position actuelle
  };

  const resetLocationSelection = () => {
    setManualLocation(null);
    setUseCurrentLocation(true);
  };

  const handleSubmit = async () => {
    // Validation
    if (!formData.categoryId || !formData.title.trim() || !formData.description.trim()) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires.');
      return;
    }

    if (formData.description.trim().length < 10) {
      Alert.alert('Erreur', 'La description doit contenir au moins 10 caractères.');
      return;
    }

    try {
      // Préparer les données de localisation
      let locationData = undefined;
      
      if (manualLocation) {
        // Utiliser la localisation sélectionnée manuellement
        locationData = {
          latitude: manualLocation.latitude,
          longitude: manualLocation.longitude,
          address: manualLocation.address || `${manualLocation.latitude.toFixed(6)}, ${manualLocation.longitude.toFixed(6)}`
        };
      } else if (useCurrentLocation && location) {
        // Utiliser la position actuelle
        locationData = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          address: `${location.coords.latitude.toFixed(6)}, ${location.coords.longitude.toFixed(6)}` // Coordonnées par défaut
        };
        
        // Essayer d'obtenir une adresse lisible
        try {
          const reverseGeocode = await Location.reverseGeocodeAsync({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          });
          
          if (reverseGeocode.length > 0) {
            const address = reverseGeocode[0];
            const addressString = [
              address.name,
              address.street,
              address.district,
              address.city,
              address.region
            ].filter(Boolean).join(', ');
            
            if (addressString) {
              locationData.address = addressString;
            }
          }
        } catch (geocodeError) {
          console.log('Geocoding failed during submit, using coordinates');
        }
      }

      const report = await createReport({
        categoryId: formData.categoryId,
        title: formData.title.trim(),
        description: formData.description.trim(),
        severity: formData.severity,
        location: locationData,
      });

      if (report) {
        // Réinitialiser le formulaire immédiatement
        setFormData({
          categoryId: 0,
          title: '',
          description: '',
          severity: 'medium',
        });

        // Appeler onReportCreated avec l'ID du rapport
        onReportCreated?.(report.id);

        // Attendre un peu pour que la base de données soit mise à jour
        setTimeout(() => {
          const locationMsg = manualLocation 
            ? ' à la localisation sélectionnée' 
            : (locationData ? ' avec votre position' : '');
          
          Alert.alert(
            '✅ Signalement créé !',
            `Votre signalement "${report.title}" a été enregistré${locationMsg}. Vous allez être redirigé vers la carte.`,
            [
              { 
                text: 'Voir sur la carte', 
                onPress: () => {
                  // Rediriger vers la page carte
                  router.push('/(tabs)/carte');
                }
              }
            ]
          );
        }, 100);
      } else {
        Alert.alert('Erreur', 'Une erreur est survenue lors de la création du signalement.');
      }
    } catch (err) {
      console.error('Error creating report:', err);
      Alert.alert('Erreur', 'Une erreur est survenue lors de la création du signalement.');
    }
  };

  return (
    <ScrollView className="flex-1">
      <Card className="p-4 m-4">
        <Text className="text-xl font-bold text-gray-900 mb-4">
          Signaler un problème de circulation
        </Text>

        {error && (
          <View className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <Text className="text-red-700">{error}</Text>
          </View>
        )}

        {/* Catégorie */}
        <View className="mb-4">
          <Text className="text-sm font-medium text-gray-700 mb-2">
            Type de problème *
          </Text>
          <View className="border border-gray-200 rounded-lg bg-white">
            <Picker
              selectedValue={formData.categoryId}
              onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: value }))}
              style={{ height: 50 }}
            >
              <Picker.Item label="Sélectionnez le type de problème" value={0} />
              {categories.map(category => (
                <Picker.Item
                  key={category.id}
                  label={`${category.icon} ${category.name}`}
                  value={category.id}
                />
              ))}
            </Picker>
          </View>
        </View>

        {/* Titre */}
        <View className="mb-4">
          <Text className="text-sm font-medium text-gray-700 mb-2">
            Résumé du problème *
          </Text>
          <TextInput
            value={formData.title}
            onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
            placeholder="Ex: Embouteillage important sur l'autoroute"
            className="border border-gray-200 rounded-lg p-3 bg-white"
            maxLength={100}
          />
          <Text className="text-xs text-gray-500 mt-1">
            {formData.title.length}/100 caractères
          </Text>
        </View>

        {/* Description */}
        <View className="mb-4">
          <Text className="text-sm font-medium text-gray-700 mb-2">
            Description du problème *
          </Text>
          <TextInput
            value={formData.description}
            onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
            placeholder="Décrivez la situation de circulation, localisation précise, impact sur le trafic..."
            multiline
            numberOfLines={4}
            className="border border-gray-200 rounded-lg p-3 bg-white h-24"
            maxLength={1000}
            textAlignVertical="top"
          />
          <Text className="text-xs text-gray-500 mt-1">
            {formData.description.length}/1000 caractères (minimum 10)
          </Text>
        </View>

        {/* Sévérité */}
        <View className="mb-4">
          <Text className="text-sm font-medium text-gray-700 mb-2">
            Impact sur la circulation
          </Text>
          <View className="border border-gray-200 rounded-lg bg-white">
            <Picker
              selectedValue={formData.severity}
              onValueChange={(value) => setFormData(prev => ({ ...prev, severity: value }))}
              style={{ height: 50 }}
            >
              <Picker.Item label="🟢 Faible - Trafic fluide avec quelques ralentissements" value="low" />
              <Picker.Item label="🟡 Modéré - Circulation ralentie" value="medium" />
              <Picker.Item label="🟠 Important - Embouteillages" value="high" />
              <Picker.Item label="🔴 Critique - Route bloquée ou très dangereux" value="critical" />
            </Picker>
          </View>
        </View>

        {/* Localisation */}
        <View className="mb-6">
          <Text className="text-sm font-medium text-gray-700 mb-2">
            📍 Localisation du problème
          </Text>
          
          {/* Localisation manuelle sélectionnée */}
          {manualLocation && (
            <View className="border border-green-200 rounded-lg p-3 bg-green-50 mb-3">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-sm font-medium text-green-700">
                  📍 Localisation sélectionnée sur la carte
                </Text>
                <TouchableOpacity
                  onPress={resetLocationSelection}
                  className="px-3 py-1 bg-green-100 rounded-full"
                >
                  <Text className="text-xs text-green-700">Changer</Text>
                </TouchableOpacity>
              </View>
              <Text className="text-xs text-green-600">
                {manualLocation.address || `${manualLocation.latitude.toFixed(6)}, ${manualLocation.longitude.toFixed(6)}`}
              </Text>
            </View>
          )}
          
          {/* Options de localisation */}
          {!manualLocation && (
            <View className="border border-gray-200 rounded-lg p-3 bg-white mb-3">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-sm text-gray-600">
                  Utiliser ma position actuelle
                </Text>
                <TouchableOpacity
                  className={`w-12 h-6 rounded-full ${useCurrentLocation ? 'bg-blue-500' : 'bg-gray-300'} justify-center`}
                  onPress={() => setUseCurrentLocation(!useCurrentLocation)}
                >
                  <View className={`w-5 h-5 rounded-full bg-white transform ${useCurrentLocation ? 'translate-x-6' : 'translate-x-1'} transition-transform`} />
                </TouchableOpacity>
              </View>
              
              {useCurrentLocation && (
                <View className="mb-3">
                  {isLoadingLocation && (
                    <Text className="text-sm text-blue-600">📡 Obtention de votre position...</Text>
                  )}
                  
                  {locationError && (
                    <View className="bg-yellow-50 border border-yellow-200 rounded p-2 mb-2">
                      <Text className="text-sm text-yellow-700">⚠️ {locationError}</Text>
                      <TouchableOpacity
                        className="mt-2"
                        onPress={getCurrentLocation}
                      >
                        <Text className="text-sm text-blue-600 underline">Réessayer</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  
                  {location && !locationError && (
                    <View className="bg-green-50 border border-green-200 rounded p-2">
                      <Text className="text-sm text-green-700">✅ Position obtenue</Text>
                      <Text className="text-xs text-green-600 mt-1">
                        📍 {location.coords.latitude.toFixed(6)}, {location.coords.longitude.toFixed(6)}
                      </Text>
                    </View>
                  )}
                  
                  {!location && !isLoadingLocation && !locationError && (
                    <TouchableOpacity
                      className="bg-blue-50 border border-blue-200 rounded p-2 mb-2"
                      onPress={getCurrentLocation}
                    >
                      <Text className="text-sm text-blue-600 text-center">📍 Obtenir ma position</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
              
              {/* Bouton pour afficher la carte */}
              <TouchableOpacity
                className="bg-purple-50 border border-purple-200 rounded p-3 flex-row items-center justify-center"
                onPress={() => setShowMapSelector(!showMapSelector)}
              >
                <Text className="text-purple-700 font-medium mr-2">🗺️</Text>
                <Text className="text-purple-700 font-medium">
                  {showMapSelector ? 'Masquer la carte' : 'Sélectionner sur la carte'}
                </Text>
              </TouchableOpacity>

              {/* Carte de sélection intégrée */}
              {showMapSelector && (
                <View className="mt-4">
                  <InlineMapSelector
                    onLocationSelected={handleLocationSelected}
                    initialLocation={
                      location 
                        ? { latitude: location.coords.latitude, longitude: location.coords.longitude }
                        : { latitude: 9.5085, longitude: -13.7122 } // Centre de Conakry par défaut
                    }
                    selectedLocation={manualLocation}
                  />
                </View>
              )}
              
              {!useCurrentLocation && !manualLocation && (
                <View className="bg-gray-50 border border-gray-200 rounded p-2 mt-3">
                  <Text className="text-sm text-gray-600">
                    ℹ️ Le signalement sera créé sans localisation précise
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Boutons */}
        <View className="flex-row space-x-3">
          {onCancel && (
            <Button
              title="Annuler"
              onPress={onCancel}
              variant="secondary"
              className="flex-1"
            />
          )}
          <Button
            title={isCreating ? "Envoi en cours..." : "Signaler le problème"}
            onPress={handleSubmit}
            disabled={isCreating}
            className="flex-1"
          />
        </View>
      </Card>
    </ScrollView>
  );
};
