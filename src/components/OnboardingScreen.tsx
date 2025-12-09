import { AntDesign, Ionicons, MaterialIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Dimensions,
  Pressable,
  Text,
  View
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingSlide {
  id: number;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const slides: OnboardingSlide[] = [
  {
    id: 1,
    title: "Bienvenue sur Speero",
    description: "L'application qui vous aide à signaler et éviter les problèmes de circulation en temps réel",
    icon: <MaterialIcons name="traffic" size={80} color="#3B82F6" />,
    color: "#3B82F6"
  },
  {
    id: 2,
    title: "Signalez les incidents",
    description: "Accident, embouteillage, travaux... Signalez rapidement les problèmes que vous rencontrez",
    icon: <AntDesign name="warning" size={80} color="#EF4444" />,
    color: "#EF4444"
  },
  {
    id: 3,
    title: "Consultez la carte",
    description: "Visualisez en temps réel tous les signalements des autres utilisateurs autour de vous",
    icon: <Ionicons name="map" size={80} color="#10B981" />,
    color: "#10B981"
  },
  // {
  //   id: 4,
  //   title: "Confirmez les signalements",
  //   description: "Aidez la communauté en confirmant les signalements que vous croisez sur votre route",
  //   icon: <AntDesign name="check-circle" size={80} color="#8B5CF6" />,
  //   color: "#8B5CF6"
  // },
  {
    id: 5,
    title: "Gagnez des points",
    description: "Plus vous participez, plus vous gagnez de points et débloquez des badges !",
    icon: <AntDesign name="trophy" size={80} color="#F59E0B" />,
    color: "#F59E0B"
  }
];

interface OnboardingScreenProps {
  onComplete: () => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Appeler onComplete avec un petit délai pour éviter les problèmes
      setTimeout(() => {
        onComplete();
      }, 100);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleSkip = () => {
    // Appeler onComplete avec un petit délai pour éviter les problèmes
    setTimeout(() => {
      onComplete();
    }, 100);
  };

  const renderDots = () => {
    return (
      <View className="flex-row justify-center items-center mb-8">
        {slides.map((_, index) => (
          <View
            key={index}
            className={`mx-1 rounded-full ${
              index === currentIndex ? 'w-8 h-3' : 'w-3 h-3'
            }`}
            style={{
              backgroundColor: index === currentIndex ? slides[currentIndex].color : '#E5E7EB',
            }}
          />
        ))}
      </View>
    );
  };

  const currentSlide = slides[currentIndex];

  return (
    <View className="flex-1 bg-white">
      {/* Header avec skip */}
      <View className="flex-row justify-between items-center pt-12 px-6 mb-8">
        <View className="w-16" />
        <Text className="text-gray-600 font-medium">
          {currentIndex + 1} / {slides.length}
        </Text>
        <Pressable onPress={handleSkip} className="p-2">
          <Text className="text-gray-500 font-medium">Passer</Text>
        </Pressable>
      </View>

      {/* Contenu principal */}
      <View className="flex-1 items-center justify-center px-8">
        {/* Icône */}
        <View className="mb-12 items-center">
          {currentSlide.icon}
        </View>

        {/* Titre */}
        <Text 
          className="text-3xl font-bold text-center mb-6 text-gray-800"
          style={{ color: currentSlide.color }}
        >
          {currentSlide.title}
        </Text>

        {/* Description */}
        <Text className="text-lg text-gray-600 text-center leading-7 px-4">
          {currentSlide.description}
        </Text>
      </View>

      {/* Footer avec navigation */}
      <View className="px-6 pb-8">
        {/* Dots indicateurs */}
        {renderDots()}

        {/* Boutons de navigation */}
        <View className="flex-row justify-between items-center">
          {/* Bouton Précédent */}
          <Pressable
            onPress={handlePrevious}
            disabled={currentIndex === 0}
            className={`p-4 rounded-full ${
              currentIndex === 0 ? 'opacity-30' : 'opacity-100'
            }`}
            style={{
              backgroundColor: currentSlide.color + '20',
            }}
          >
            <AntDesign 
              name="arrow-left" 
              size={24} 
              color={currentIndex === 0 ? '#9CA3AF' : currentSlide.color} 
            />
          </Pressable>

          {/* Bouton Suivant/Terminer */}
          {/* <Pressable
            onPress={handleNext}
            className="flex-1 mx-4 rounded-2xl p-4 items-center justify-center"
            style={{
              backgroundColor: currentSlide.color,
            }}
          >
            <Text className="text-white font-bold text-lg">
              {currentIndex === slides.length - 1 ? 'Commencer' : 'Suivant'}
            </Text>
          </Pressable> */}

          {/* Bouton Suivant (flèche) */}
          <Pressable
            onPress={handleNext}
            className="p-4 rounded-full"
            style={{
              backgroundColor: currentSlide.color + '20',
            }}
          >
            <AntDesign 
              name={currentIndex === slides.length - 1 ? "check" : "arrow-right"} 
              size={24} 
              color={currentSlide.color} 
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
