// Utilitaires spécifiques aux plateformes iOS/Android
import { Platform } from 'react-native';

export const isIOS = Platform.OS === 'ios';
export const isAndroid = Platform.OS === 'android';

// Styles spécifiques iOS pour SafeAreaView
export const getSafeAreaStyle = () => {
  if (isIOS) {
    return {
      paddingTop: 20, // Ajout d'espace pour la status bar sur iOS
    };
  }
  return {};
};

// Configuration WebView optimisée pour iOS
export const getWebViewProps = () => {
  const baseProps = {
    javaScriptEnabled: true,
    domStorageEnabled: true,
    allowsInlineMediaPlaybook: true,
    scrollEnabled: true,
    bounces: false,
  };

  if (isIOS) {
    return {
      ...baseProps,
      allowsBackForwardNavigationGestures: false,
      dataDetectorTypes: 'none' as any,
      decelerationRate: 'normal' as any,
      automaticallyAdjustContentInsets: false,
      contentInset: { top: 0, left: 0, bottom: 0, right: 0 },
      contentInsetAdjustmentBehavior: 'never' as any,
    };
  }

  return baseProps;
};

// Configuration pour les gestes sur iOS
export const getTouchProps = () => {
  if (isIOS) {
    return {
      delayPressIn: 0,
      delayPressOut: 0,
      delayLongPress: 500,
    };
  }
  return {
    delayPressIn: 50,
    delayPressOut: 100,
    delayLongPress: 500,
  };
};

// Classes CSS conditionnelles pour iOS
export const getConditionalStyles = (iosClass: string, androidClass: string = '') => {
  return isIOS ? iosClass : androidClass;
};

// Configuration des permissions de géolocalisation
export const getLocationOptions = () => {
  const baseOptions = {
    accuracy: 6, // BALANCED pour économiser la batterie
    timeInterval: 10000,
    distanceInterval: 10,
  };

  if (isIOS) {
    return {
      ...baseOptions,
      accuracy: 5, // BEST_FOR_NAVIGATION sur iOS
      enableHighAccuracy: true,
    };
  }

  return baseOptions;
};

// Configuration des animations optimisée pour iOS
export const getAnimationConfig = () => {
  if (isIOS) {
    return {
      duration: 250,
      useNativeDriver: true,
      tension: 150,
      friction: 8,
    };
  }
  
  return {
    duration: 200,
    useNativeDriver: true,
    tension: 120,
    friction: 7,
  };
};

export default {
  isIOS,
  isAndroid,
  getSafeAreaStyle,
  getWebViewProps,
  getTouchProps,
  getConditionalStyles,
  getLocationOptions,
  getAnimationConfig,
};
