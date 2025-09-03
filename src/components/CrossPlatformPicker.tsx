import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';

interface PickerOption {
  label: string;
  value: any;
  icon?: string;
}

interface CrossPlatformPickerProps {
  selectedValue: any;
  onValueChange: (value: any) => void;
  options: PickerOption[];
  placeholder?: string;
  style?: any;
  disabled?: boolean;
}

export const CrossPlatformPicker: React.FC<CrossPlatformPickerProps> = ({
  selectedValue,
  onValueChange,
  options,
  placeholder = "Sélectionner une option",
  style,
  disabled = false
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  
  const selectedOption = options.find(option => option.value === selectedValue);
  const displayText = selectedOption ? selectedOption.label : placeholder;
  
  const handleSelect = (value: any) => {
    onValueChange(value);
    setModalVisible(false);
  };

  if (Platform.OS === 'android') {
    // Sur Android, utiliser le Picker natif qui fonctionne bien
    const { Picker } = require('@react-native-picker/picker');
    return (
      <View className="border border-gray-200 rounded-lg bg-white" style={style}>
        <Picker
          selectedValue={selectedValue}
          onValueChange={onValueChange}
          enabled={!disabled}
          style={{ height: 50 }}
        >
          {options.map((option, index) => (
            <Picker.Item
              key={index}
              label={option.label}
              value={option.value}
            />
          ))}
        </Picker>
      </View>
    );
  }

  // Sur iOS, utiliser un Modal personnalisé
  return (
    <>
      <TouchableOpacity
        onPress={() => !disabled && setModalVisible(true)}
        disabled={disabled}
        className={`
          border border-gray-200 rounded-lg bg-white p-3 flex-row items-center justify-between
          ${disabled ? 'opacity-50' : ''}
        `}
        style={[{ minHeight: 50 }, style]}
      >
        <Text 
          className={`flex-1 ${selectedOption ? 'text-gray-900' : 'text-gray-500'}`}
          numberOfLines={1}
        >
          {displayText}
        </Text>
        <Ionicons 
          name="chevron-down" 
          size={20} 
          color={disabled ? "#9CA3AF" : "#6B7280"} 
        />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-3xl max-h-3/4">
            {/* Header */}
            <View className="flex-row items-center justify-between p-4 border-b border-gray-200">
              <Text className="text-lg font-semibold text-gray-900">
                {placeholder}
              </Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                className="p-2 rounded-full bg-gray-100"
              >
                <Ionicons name="close" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* Options */}
            <ScrollView className="max-h-96">
              {options.map((option, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleSelect(option.value)}
                  className={`
                    p-4 border-b border-gray-100 flex-row items-center
                    ${selectedValue === option.value ? 'bg-blue-50' : 'bg-white'}
                  `}
                >
                  <Text 
                    className={`flex-1 text-base ${
                      selectedValue === option.value 
                        ? 'text-blue-600 font-medium' 
                        : 'text-gray-900'
                    }`}
                  >
                    {option.label}
                  </Text>
                  {selectedValue === option.value && (
                    <Ionicons name="checkmark-circle" size={20} color="#3B82F6" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Footer avec bouton d'annulation */}
            <View className="p-4 border-t border-gray-200">
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                className="bg-gray-100 rounded-lg p-3"
              >
                <Text className="text-gray-700 font-medium text-center">
                  Annuler
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};
