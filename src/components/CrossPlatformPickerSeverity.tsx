import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';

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

export const CrossPlatformPickerSeverity: React.FC<CrossPlatformPickerProps> = ({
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

  // Utiliser un modal personnalisé sur toutes les plateformes pour plus de consistance
  // if (Platform.OS === 'android') {
  //   // Le Picker natif Android peut avoir des problèmes d'affichage dans certains builds
  //   const { Picker } = require('@react-native-picker/picker');
  //   return (
  //     <View className="border border-gray-200 rounded-lg bg-white" style={style}>
  //       <Picker
  //         selectedValue={selectedValue}
  //         onValueChange={onValueChange}
  //         enabled={!disabled}
  //         style={{ height: 50 }}
  //       >
  //         {options.map((option, index) => (
  //           <Picker.Item
  //             key={index}
  //             label={option.label}
  //             value={option.value}
  //           />
  //         ))}
  //       </Picker>
  //     </View>
  //   );
  // }

  // Utiliser un Modal personnalisé sur toutes les plateformes pour une expérience consistante
  return (
    <>
      <TouchableOpacity
        onPress={() => !disabled && setModalVisible(true)}
        disabled={disabled}
        className={`
          border border-gray-300 rounded-lg bg-white p-4 flex-row items-center justify-between
          ${disabled ? 'opacity-50' : ''}
          ${selectedOption ? 'border-gray-300' : 'border-gray-200'}
        `}
        style={[{ minHeight: 50 }, style]}
      >
        <Text 
          className={`flex-1 text-base ${selectedOption ? 'text-gray-900 font-medium' : 'text-gray-500'}`}
          numberOfLines={1}
        >
          {displayText}
        </Text>
        <Ionicons 
          name="chevron-down" 
          size={20} 
          color={disabled ? "#9CA3AF" : (selectedOption ? "#374151" : "#6B7280")} 
        />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
        statusBarTranslucent={true}
      >
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-white rounded-t-3xl max-h-3/4 shadow-2xl">
            {/* Header avec amélioration visuelle */}
            <View className="flex-row items-center justify-between p-4 border-b border-gray-200 bg-gray-50 rounded-t-3xl">
              <Text className="text-lg font-semibold text-gray-900">
                {placeholder}
              </Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                className="p-2 rounded-full bg-gray-200 hover:bg-gray-300"
              >
                <Ionicons name="close" size={20} color="#374151" />
              </TouchableOpacity>
            </View>

            {/* Options avec amélioration visuelle */}
            <ScrollView className="max-h-96" showsVerticalScrollIndicator={false}>
              {options.map((option, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleSelect(option.value)}
                  className={`
                    p-4 flex-row items-center justify-between
                    ${selectedValue === option.value 
                      ? 'bg-blue-50 border-l-4 border-blue-500' 
                      : 'bg-white border-b border-gray-100'
                    }
                  `}
                  style={{
                    borderBottomWidth: index === options.length - 1 ? 0 : 1
                  }}
                >
                  <Text 
                    className={`flex-1 text-base ${
                      selectedValue === option.value 
                        ? 'text-blue-700 font-semibold' 
                        : 'text-gray-900'
                    }`}
                  >
                    {option.label}
                  </Text>
                  {selectedValue === option.value && (
                    <View className="bg-blue-500 rounded-full p-1">
                      <Ionicons name="checkmark" size={16} color="white" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Footer avec amélioration visuelle */}
            <View className="p-4 border-t border-gray-200 bg-gray-50">
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                className="bg-gray-200 rounded-lg p-3 hover:bg-gray-300"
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
