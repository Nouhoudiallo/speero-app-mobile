import 'dotenv/config';

export default {
  expo: {
    name: "Speero",
    slug: "speero",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icons/icon-light.png",
    scheme: "speero",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
      infoPlist: {
        NSLocationWhenInUseUsageDescription:
          "Cette app utilise votre localisation pour afficher les bouchons près de vous et vous permettre de signaler votre position.",
        NSLocationAlwaysAndWhenInUseUsageDescription:
          "Cette app utilise votre localisation pour améliorer l'expérience utilisateur et fournir des informations de trafic précises.",
        NSCameraUsageDescription:
          "Cette app utilise l'appareil photo pour prendre des photos lors des signalements.",
        NSMicrophoneUsageDescription:
          "Cette app peut utiliser le microphone pour enregistrer des notes audio.",
        ITSAppUsesNonExemptEncryption: false,
      },
      bundleIdentifier: "com.nouhoucode.speerodriver",
      icon: "./assets/images/icons/icon-light.png",
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/icons/icon-light.png",
      },
      permissions: [
        "ACCESS_COARSE_LOCATION",
        "ACCESS_FINE_LOCATION",
        "ACCESS_BACKGROUND_LOCATION",
        "CAMERA",
        "RECORD_AUDIO",
        "INTERNET",
        "ACCESS_NETWORK_STATE",
        "VIBRATE",
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION",
      ],
      edgeToEdgeEnabled: true,
      package: "com.nouhoucode.speerodriver",
      intentFilters: [
        {
          action: "VIEW",
          autoVerify: true,
          data: [
            {
              scheme: "speero-driver",
            },
          ],
          category: ["BROWSABLE", "DEFAULT"],
        },
      ],
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/favicon.png",
    },
    plugins: [
      "expo-router",
      [
        "expo-notifications",
        {
          icon: "./assets/images/icons/icon-dark.png",
          color: "#3B82F6",
          defaultChannel: "default",
        },
      ],
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission:
            "Cette app utilise votre localisation pour améliorer l'expérience utilisateur et fournir des informations de trafic précises.",
          locationWhenInUsePermission:
            "Cette app utilise votre localisation pour afficher les bouchons près de vous et vous permettre de signaler votre position.",
          isIosBackgroundLocationEnabled: false,
        },
      ],
      [
        "expo-splash-screen",
        {
          image: "./assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff",
        },
      ],
      "expo-secure-store",
    ],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      router: {},
      eas: {
        projectId: "c520d37b-5105-4fdf-8a21-b0a72620ac47",
      },
      CLERK_PUBLISHABLE_KEY: process.env.CLERK_PUBLISHABLE_KEY,
      CONVEX_URL: process.env.EXPO_PUBLIC_CONVEX_URL,
    },
    owner: "nouhou-code",
  },
};
