import { useAuth } from '@clerk/clerk-expo';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import OnboardingScreen from '../../src/components/OnboardingScreen';
import { useOnboarding } from '../../src/hooks/useOnboarding';

export default function TabLayout() {
  const { isSignedIn } = useAuth();
  const { shouldShowOnboarding, isChecking, completeOnboarding } = useOnboarding();

  console.log('🔍 TabLayout - isSignedIn:', isSignedIn, 'isChecking:', isChecking, 'shouldShowOnboarding:', shouldShowOnboarding);

  if (!isSignedIn) {
    return <Redirect href={"/sign-in"} />;
  }

  // Affichage du loader pendant la vérification du statut d'onboarding
  if (isChecking) {
    console.log('⏳ Affichage du loader de vérification...');
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-600 mt-4">Préparation de votre expérience...</Text>
      </View>
    );
  }

  // Affichage de l'onboarding si nécessaire
  if (shouldShowOnboarding) {
    console.log('🎯 Affichage de l\'onboarding...');
    return <OnboardingScreen onComplete={completeOnboarding} />;
  }

  console.log('📱 Affichage de l\'application principale...');
  return (
    <Tabs 
      screenOptions={{ 
        tabBarActiveTintColor: '#3B82F6',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          height: 85,
          paddingBottom: 25,
          paddingTop: 15,
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: -2,
          },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginTop: 5,
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ color, focused }) => (
            <FontAwesome 
              size={focused ? 26 : 24} 
              name="home" 
              color={color} 
            />
          ),
        }}
      />
      <Tabs.Screen
        name="carte"
        options={{
          title: 'Carte',
          tabBarIcon: ({ color, focused }) => (
            <FontAwesome 
              size={focused ? 26 : 24} 
              name="map" 
              color={color} 
            />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Signalements',
          tabBarIcon: ({ color, focused }) => (
            <FontAwesome 
              size={focused ? 26 : 24} 
              name="warning" 
              color={color} 
            />
          ),
        }}
      />
      <Tabs.Screen
      name='profile'
      options={{
        title: 'Profil',
        tabBarIcon: ({ color, focused }) => (
          <FontAwesome 
            size={focused ? 26 : 24} 
            name="user" 
            color={color} 
          />
        ),
      }}
      />
      <Tabs.Screen
        name='settings'
        options={{
          title: 'Paramètres',
          tabBarIcon: ({ color, focused }) => (
            <FontAwesome 
              size={focused ? 26 : 24} 
              name="cog" 
              color={color} 
            />
          ),
        }}
      />
    </Tabs>
  );
}
