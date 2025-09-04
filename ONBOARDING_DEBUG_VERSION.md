# 🐛 VERSION DE DEBUG - ONBOARDING DÉSACTIVÉ

Si vous continuez à avoir des crashes avec l'onboarding, vous pouvez temporairement le désactiver en remplaçant le contenu de `app/(tabs)/_layout.tsx` par celui-ci :

```tsx
import { useAuth } from '@clerk/clerk-expo';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Redirect, Tabs } from 'expo-router';

export default function TabLayout() {
  const { isSignedIn } = useAuth();

  if (!isSignedIn) {
    return <Redirect href={"/sign-in"} />;
  }

  // TEMPORAIRE : Onboarding désactivé pour debug
  console.log('📱 Onboarding désactivé - Affichage direct de l\'application');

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
```

Cette version supprime complètement l'onboarding pour tester si c'est bien la source du problème.
