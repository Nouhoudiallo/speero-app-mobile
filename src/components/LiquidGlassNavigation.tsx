import FontAwesome from '@expo/vector-icons/FontAwesome';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import React, { useEffect } from 'react';
import { Dimensions, Platform, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
    FadeIn,
    interpolate,
    SlideInDown,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

interface NavigationItem {
  name: string;
  title: string;
  icon: string;
}

const navigationItems: NavigationItem[] = [
  { name: 'index', title: 'Accueil', icon: 'home' },
  { name: 'carte', title: 'Carte', icon: 'map' },
  { name: 'reports', title: 'Signalements', icon: 'warning' },
  { name: 'profile', title: 'Profil', icon: 'user' },
  { name: 'settings', title: 'Paramètres', icon: 'cog' },
];

export const LiquidGlassNavigation: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  
  // Valeurs animées pour les effets liquid glass
  const pressScale = useSharedValue(1);
  const glowIntensity = useSharedValue(0);
  const liquidOffset = useSharedValue(0);
  const activeIndicatorWidth = useSharedValue(0);

  const currentRouteIndex = state.index;

  const handlePress = (routeName: string, index: number) => {
    // Animation de pression
    pressScale.value = withSpring(0.95, { duration: 100 }, () => {
      pressScale.value = withSpring(1);
    });
    
    // Animation du glow
    glowIntensity.value = withTiming(1, { duration: 200 }, () => {
      glowIntensity.value = withTiming(0, { duration: 800 });
    });
    
    // Animation de l'indicateur liquide
    const buttonWidth = width / navigationItems.length;
    liquidOffset.value = withSpring(index * buttonWidth, {
      damping: 15,
      stiffness: 100,
    });
    
    // Navigation vers la route
    const event = navigation.emit({
      type: 'tabPress',
      target: state.routes[index].key,
      canPreventDefault: true,
    });

    if (!event.defaultPrevented) {
      navigation.navigate(routeName);
    }
  };

  // Effet d'animation d'entrée
  useEffect(() => {
    activeIndicatorWidth.value = withSpring(60, { damping: 12, stiffness: 100 });
    // Initialiser la position de l'indicateur
    const buttonWidth = width / navigationItems.length;
    liquidOffset.value = currentRouteIndex * buttonWidth;
  }, [currentRouteIndex]);

  // Style animé pour l'effet de pression
  const pressAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  // Style animé pour l'effet de glow
  const glowAnimatedStyle = useAnimatedStyle(() => ({
    shadowOpacity: interpolate(glowIntensity.value, [0, 1], [0.1, 0.8]),
    shadowRadius: interpolate(glowIntensity.value, [0, 1], [8, 20]),
  }));

  // Style animé pour l'indicateur liquide
  const liquidIndicatorStyle = useAnimatedStyle(() => ({
    width: activeIndicatorWidth.value,
    transform: [{ translateX: liquidOffset.value }],
  }));

  return (
    <Animated.View 
      entering={SlideInDown.delay(300).springify()}
      className="absolute bottom-0 left-0 right-0 z-50"
    >
      {/* Glassmorphism Background with enhanced blur */}
      <BlurView
        intensity={Platform.OS === 'ios' ? 100 : 80}
        tint="extraLight"
        className="absolute inset-0 rounded-t-3xl"
        style={{
          backgroundColor: Platform.OS === 'ios' 
            ? 'rgba(255, 255, 255, 0.05)' 
            : 'rgba(255, 255, 255, 0.1)',
        }}
      />
      
      {/* Navigation Container */}
      <Animated.View 
        style={[
          pressAnimatedStyle, 
          glowAnimatedStyle,
          {
            paddingBottom: Platform.OS === 'ios' ? Math.max(insets.bottom, 20) + 10 : 20,
            shadowColor: '#3B82F6',
            shadowOffset: { width: 0, height: 4 },
          }
        ]}
        className="px-4 pt-6 pb-2" 
      >
        {/* Enhanced Liquid Glass Effect Container */}
        <View className="bg-white/15 rounded-3xl p-2 backdrop-blur-xl border border-white/20 shadow-2xl">
          {/* Liquid indicator background */}
          <Animated.View
            style={[liquidIndicatorStyle]}
            className="absolute top-2 h-14 bg-blue-500/20 rounded-2xl"
          />
          
          <View className="flex-row justify-around items-center py-1">
            {state.routes.map((route, index) => {
              const { options } = descriptors[route.key];
              const isFocused = state.index === index;
              
              // Trouver l'icône correspondante
              const navItem = navigationItems.find(item => item.name === route.name);
              const icon = navItem?.icon || 'circle';
              const title = options.title || navItem?.title || route.name;
              
              return (
                <TouchableOpacity
                  key={route.key}
                  onPress={() => handlePress(route.name, index)}
                  className={`items-center justify-center px-3 py-3 rounded-2xl ${
                    isFocused 
                      ? 'bg-white/25 shadow-lg' 
                      : 'bg-transparent'
                  }`}
                  style={{
                    minWidth: 60,
                    transform: isFocused ? [{ scale: 1.08 }] : [{ scale: 1 }],
                  }}
                >
                  {/* Enhanced Icon with liquid glass effect */}
                  <Animated.View
                    entering={isFocused ? FadeIn.delay(100) : undefined}
                    className={`w-9 h-9 items-center justify-center rounded-xl ${
                      isFocused 
                        ? 'bg-blue-500/90 shadow-xl' 
                        : 'bg-white/15'
                    }`}
                    style={{
                      shadowColor: isFocused ? '#3B82F6' : 'transparent',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: isFocused ? 0.4 : 0,
                      shadowRadius: isFocused ? 8 : 0,
                      elevation: isFocused ? 8 : 0,
                    }}
                  >
                    <FontAwesome
                      name={icon as any}
                      size={isFocused ? 20 : 18}
                      color={isFocused ? '#FFFFFF' : '#64748B'}
                      style={{
                        textShadowColor: isFocused ? 'rgba(0,0,0,0.3)' : 'transparent',
                        textShadowOffset: { width: 0, height: 1 },
                        textShadowRadius: 2,
                      }}
                    />
                  </Animated.View>
                  
                  {/* Enhanced Label with glass effect */}
                  <Text
                    className={`text-xs mt-2 font-semibold ${
                      isFocused 
                        ? 'text-blue-600' 
                        : 'text-slate-500'
                    }`}
                    style={{
                      fontSize: 10,
                      textShadowColor: 'rgba(255, 255, 255, 0.8)',
                      textShadowOffset: { width: 0, height: 1 },
                      textShadowRadius: 1,
                      fontWeight: isFocused ? '700' : '500',
                    }}
                  >
                    {title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Enhanced floating indicator with liquid effect */}
        <View className="absolute top-3 left-0 right-0 h-1">
          <View className="flex-row justify-around">
            {state.routes.map((route, index) => (
              <Animated.View
                key={`indicator-${route.key}`}
                entering={state.index === index ? FadeIn.delay(200) : undefined}
                className={`w-10 h-1 rounded-full ${
                  state.index === index 
                    ? 'bg-blue-400' 
                    : 'bg-transparent'
                }`}
                style={{
                  shadowColor: '#3B82F6',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: state.index === index ? 0.6 : 0,
                  shadowRadius: 6,
                  elevation: state.index === index ? 4 : 0,
                }}
              />
            ))}
          </View>
        </View>
      </Animated.View>

      {/* Enhanced gradient overlay for better liquid effect */}
      <View
        className="absolute bottom-0 left-0 right-0 rounded-t-3xl"
        style={{
          height: Platform.OS === 'ios' ? Math.max(insets.bottom, 20) + 40 : 40,
          backgroundColor: 'transparent',
          pointerEvents: 'none',
        }}
      >
        <BlurView
          intensity={30}
          tint="extraLight"
          className="flex-1 rounded-t-3xl"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.02)',
          }}
        />
      </View>
    </Animated.View>
  );
};
