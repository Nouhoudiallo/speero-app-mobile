import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useCreateReport, useReportCategories } from '../hooks/useReportsNew';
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

  const [filteredCategories, setFilteredCategories] = useState<any[]>([]);

  // Utiliser toutes les catégories disponibles
  useEffect(() => {
    setFilteredCategories(categories);
  }, [categories]);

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
      const report = await createReport({
        title: formData.title.trim(),
        description: formData.description.trim(),
        categoryId: formData.categoryId,
        severity: formData.severity,
      });

      if (report) {
        Alert.alert(
          '✅ Signalement créé !',
          'Votre signalement a été créé avec succès. Vous allez être redirigé vers la carte.',
          [
            { 
              text: 'Voir sur la carte', 
              onPress: () => {
                onReportCreated?.(report.id);
                router.push('/(tabs)/carte');
              }
            }
          ]
        );
        
        // Réinitialiser le formulaire
        setFormData({
          categoryId: 0,
          title: '',
          description: '',
          severity: 'medium',
        });
      }
    } catch (err) {
      Alert.alert('Erreur', 'Une erreur est survenue lors de la création du signalement.');
    }
  };

  const renderCategorySelector = () => (
    <View className="mb-4">
      <Text className="text-sm font-medium text-gray-700 mb-2">
        Catégorie *
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row space-x-2">
          {filteredCategories.map(category => (
            <TouchableOpacity
              key={category.id}
              onPress={() => setFormData(prev => ({ ...prev, categoryId: category.id }))}
              className={`p-3 rounded-lg border-2 min-w-[120px] items-center ${
                formData.categoryId === category.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 bg-white'
              }`}
            >
              <Text className="text-xl mb-1">{category.icon || '🚦'}</Text>
              <Text className={`text-xs font-medium text-center ${
                formData.categoryId === category.id ? 'text-blue-700' : 'text-gray-600'
              }`}>
                {category.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );

  const renderSeveritySelector = () => (
    <View className="mb-4">
      <Text className="text-sm font-medium text-gray-700 mb-2">
        Niveau de sévérité
      </Text>
      <View className="flex-row space-x-2">
        {[
          { key: 'low', label: 'Faible', icon: '🟢' },
          { key: 'medium', label: 'Moyen', icon: '🟡' },
          { key: 'high', label: 'Élevé', icon: '🟠' },
          { key: 'critical', label: 'Critique', icon: '🔴' },
        ].map(severity => (
          <TouchableOpacity
            key={severity.key}
            onPress={() => setFormData(prev => ({ ...prev, severity: severity.key as any }))}
            className={`flex-1 p-2 rounded-lg border-2 items-center ${
              formData.severity === severity.key
                ? 'border-red-500 bg-red-50'
                : 'border-gray-200 bg-white'
            }`}
          >
            <Text className="text-lg mb-1">{severity.icon}</Text>
            <Text className={`text-xs font-medium ${
              formData.severity === severity.key ? 'text-red-700' : 'text-gray-600'
            }`}>
              {severity.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <ScrollView className="flex-1">
      <Card className="p-4 m-4">
        <Text className="text-xl font-bold text-gray-900 mb-4">
          🚦 Signaler un problème de trafic
        </Text>

        {error && (
          <View className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <Text className="text-red-700">{error}</Text>
          </View>
        )}

        {renderCategorySelector()}

        {/* Titre */}
        <View className="mb-4">
          <Text className="text-sm font-medium text-gray-700 mb-2">
            Titre du signalement *
          </Text>
          <TextInput
            value={formData.title}
            onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
            placeholder="Ex: Embouteillage route de Donka"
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
            Description détaillée *
          </Text>
          <TextInput
            value={formData.description}
            onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
            placeholder="Décrivez la situation du trafic en détail..."
            multiline
            numberOfLines={4}
            className="border border-gray-200 rounded-lg p-3 bg-white h-24"
            maxLength={500}
            textAlignVertical="top"
          />
          <Text className="text-xs text-gray-500 mt-1">
            {formData.description.length}/500 caractères (minimum 10)
          </Text>
        </View>

        {renderSeveritySelector()}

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
            title={isCreating ? "Création..." : "Créer le signalement"}
            onPress={handleSubmit}
            disabled={isCreating}
            className="flex-1"
          />
        </View>
      </Card>
    </ScrollView>
  );
};
