import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';

// Configurer le logger pour supprimer les avertissements en mode strict
configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false, // Désactive le mode strict qui génère les avertissements
});
