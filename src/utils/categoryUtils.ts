/**
 * Utilitaires pour la gestion des catégories de signalements
 */

export interface ReportCategory {
  id: string;
  name: string;
  emoji: string;
  description: string;
  color: string;
}

/**
 * Liste complète des catégories de signalements utilisées dans le cloud
 */
export const REPORT_CATEGORIES: ReportCategory[] = [
  {
    id: 'traffic_jam',
    name: 'Embouteillage',
    emoji: '🚗',
    description: 'Circulation dense ou bloquée',
    color: '#EF4444' // Rouge
  },
  {
    id: 'accident',
    name: 'Accident',
    emoji: '⚠️',
    description: 'Accident de la circulation',
    color: '#DC2626' // Rouge foncé
  },
  {
    id: 'road_closure',
    name: 'Route fermée',
    emoji: '🚧',
    description: 'Route fermée temporairement ou définitivement',
    color: '#F59E0B' // Orange
  },
  {
    id: 'construction',
    name: 'Travaux',
    emoji: '🏗️',
    description: 'Travaux de construction ou réparation',
    color: '#D97706' // Orange foncé
  },
  {
    id: 'pothole',
    name: 'Nid de poule',
    emoji: '🕳️',
    description: 'Trou ou dégradation de la chaussée',
    color: '#78716C' // Gris
  },
  {
    id: 'broken_traffic_light',
    name: 'Feu cassé',
    emoji: '🚦',
    description: 'Feu de signalisation en panne',
    color: '#F59E0B' // Orange
  },
  {
    id: 'flooding',
    name: 'Inondation',
    emoji: '🌊',
    description: 'Route inondée ou difficile de passage',
    color: '#3B82F6' // Bleu
  },
  {
    id: 'vehicle_breakdown',
    name: 'Panne véhicule',
    emoji: '🔧',
    description: 'Véhicule en panne gênant la circulation',
    color: '#8B5CF6' // Violet
  },
  {
    id: 'road_damage',
    name: 'Route endommagée',
    emoji: '🛣️',
    description: 'Dégâts importants sur la chaussée',
    color: '#6B7280' // Gris foncé
  },
  {
    id: 'hazard',
    name: 'Danger général',
    emoji: '⚡',
    description: 'Autre danger sur la route',
    color: '#EF4444' // Rouge
  }
];

/**
 * Obtenir une catégorie par son ID
 */
export const getCategoryById = (categoryId: string): ReportCategory | null => {
  return REPORT_CATEGORIES.find(cat => cat.id === categoryId) || null;
};





/**
 * Obtenir le nom complet d'une catégorie (avec emoji)
 */
export const getCategoryDisplayName = (categoryId: string): string => {
  const category = getCategoryById(categoryId);
  if (!category) return categoryId;
  return `${category.emoji} ${category.name}`;
};

/**
 * Obtenir le nom simple d'une catégorie (sans emoji)
 */
export const getCategoryName = (categoryId: string): string => {
  const category = getCategoryById(categoryId);
  if (!category) return categoryId;
  return category.name;
};

/**
 * Obtenir la couleur d'une catégorie
 */
export const getCategoryColor = (categoryId: string): string => {
  const category = getCategoryById(categoryId);
  if (!category) return '#6B7280'; // Gris par défaut
  return category.color;
};

/**
 * Obtenir l'emoji d'une catégorie
 */
export const getCategoryEmoji = (categoryId: string): string => {
  const category = getCategoryById(categoryId);
  if (!category) return '📍'; // Emoji par défaut
  return category.emoji;
};

/**
 * Obtenir les catégories formatées pour un picker/sélecteur
 */
export const getCategoriesForPicker = () => {
  return REPORT_CATEGORIES.map(cat => ({
    label: `${cat.emoji} ${cat.name}`,
    value: cat.id,
    description: cat.description
  }));
};

/**
 * Valider qu'un ID de catégorie existe
 */
export const isValidCategoryId = (categoryId: string): boolean => {
  return REPORT_CATEGORIES.some(cat => cat.id === categoryId);
};

/**
 * Obtenir les catégories les plus courantes (pour affichage prioritaire)
 */
export const getCommonCategories = (): ReportCategory[] => {
  return REPORT_CATEGORIES.filter(cat => 
    ['traffic_jam', 'accident', 'road_closure', 'construction', 'pothole'].includes(cat.id)
  );
};

/**
 * Mapping entre les IDs string (nouveaux) et les IDs numériques (base de données)
 * La base de données Supabase utilise des entiers pour category_id
 */
export const CATEGORY_ID_MAPPING: Record<string, number> = {
  'traffic_jam': 1,
  'accident': 2,
  'road_closure': 3,
  'construction': 4,
  'pothole': 5,
  'broken_traffic_light': 6,
  'flooding': 7,
  'vehicle_breakdown': 8,
  'road_damage': 9,
  'hazard': 10
};

/**
 * Mapping inverse : ID numérique vers ID string
 */
export const NUMERIC_TO_STRING_MAPPING: Record<number, string> = {
  1: 'traffic_jam',
  2: 'accident',
  3: 'road_closure',
  4: 'construction',
  5: 'pothole',
  6: 'broken_traffic_light',
  7: 'flooding',
  8: 'vehicle_breakdown',
  9: 'road_damage',
  10: 'hazard'
};

/**
 * Convertir un ID de catégorie string vers l'ID numérique pour la base de données
 */
export const getCategoryNumericId = (stringId: string): number => {
  return CATEGORY_ID_MAPPING[stringId] || 1; // Par défaut: traffic_jam
};

/**
 * Convertir un ID numérique de la base de données vers l'ID string
 */
export const getCategoryStringId = (numericId: number): string => {
  return NUMERIC_TO_STRING_MAPPING[numericId] || 'traffic_jam';
};

/**
 * Mapper une ancienne catégorie vers une nouvelle (pour migration)
 */
export const mapLegacyCategory = (oldCategory: string): string => {
  const mapping: Record<string, string> = {
    '1': 'traffic_jam',       // 1 -> Embouteillage  
    '2': 'accident',          // 2 -> Accident
    '3': 'road_closure',      // 3 -> Route fermée
    '4': 'construction',      // 4 -> Travaux
    '5': 'pothole',           // 5 -> Nid de poule
    'infrastructure': 'construction',
    'security': 'accident',
    'environment': 'flooding',
    'transport': 'traffic_jam',
    'public_services': 'broken_traffic_light'
  };

  return mapping[oldCategory] || 'traffic_jam'; // Par défaut: embouteillage
};

export default REPORT_CATEGORIES;
