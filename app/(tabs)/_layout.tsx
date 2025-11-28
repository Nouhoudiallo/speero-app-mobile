import { api } from '@/convex/_generated/api';
import { useAuth } from '@clerk/clerk-expo';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useMutation, useQuery } from 'convex/react';
import { Redirect, Tabs } from 'expo-router';
import { View } from 'react-native';
import OnboardingScreen from '../../src/components/OnboardingScreen';

export default function TabLayout() {
  const { isSignedIn } = useAuth();
    const currentUser = useQuery(api.users.currentUser)
    const updateOnboardingStatus = useMutation(api.users.updateOnboardingStatus);
  
const handleCompleteOnboarding = async () => {
    if (currentUser?.has_completed_onboarding === true) return;
    try {
      console.log('✅ Finalisation de l\'onboarding...');
      if(currentUser?.has_completed_onboarding === false){
      await updateOnboardingStatus({
        hasCompletedOnboarding: true,
      });
    }
    } catch (error) {
      console.error('❌ Erreur lors de la finalisation de l\'onboarding:', error);
    }
  };

  if (!isSignedIn) {
    return <Redirect href={"/sign-in"} />;
  }

 



  // Affichage de l'onboarding si nécessaire
  if (currentUser?.has_completed_onboarding === false) {
    console.log('🎯 Affichage de l\'onboarding...');
    return <OnboardingScreen onComplete={handleCompleteOnboarding} />;
  }

  console.log('📱 Affichage de l\'application principale...');
  
  // Utiliser les tabs classiques sur toutes les plateformes
  return (
    <Tabs 
      screenOptions={{ 
        tabBarActiveTintColor: '#3B82F6',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          // position: 'relative',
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
        tabBarShowLabel: false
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
      {/* <Tabs.Screen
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
      /> */}

<Tabs.Screen
  name="reports"
  options={{
    title: "Signalements",
    tabBarIcon: ({ focused }) => (
      <View
        style={{
          position: "absolute",
          top: -22,                     // remonte exactement au bon niveau
          width: 58,
          height: 58,
          borderRadius: 58 / 2,         // cercle parfait
          backgroundColor: focused ? "#DC2626" : "#EF4444", // rouge propre
          justifyContent: "center",
          alignItems: "center",
          shadowColor: "#000",
          shadowOpacity: 0.25,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 },
          elevation: 6,                 // ombre Android
        }}
      >
        <FontAwesome
          name="warning"
          size={28}
          color="#FFF"                  // icône bien visible
        />
      </View>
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
