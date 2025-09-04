/**
 * Utilitaires pour manipuler des coordonnées géographiques
 */
import { calculateDistance } from './numberUtils';

/**
 * Interface pour les coordonnées géographiques
 */
export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

/**
 * Vérifie si les coordonnées sont valides
 */
export const areValidCoordinates = (coords: GeoCoordinates): boolean => {
  return (
    coords.latitude >= -90 && 
    coords.latitude <= 90 && 
    coords.longitude >= -180 && 
    coords.longitude <= 180
  );
};

/**
 * Génère un hash pour un point géographique (pour identification approximative)
 * Précision déterminée par le facteur de scale (plus élevé = plus précis)
 */
export const geoPointToHash = (coords: GeoCoordinates, scale: number = 1000): string => {
  return `${Math.floor(coords.latitude * scale)}_${Math.floor(coords.longitude * scale)}`;
};

/**
 * Vérifie si deux points sont proches l'un de l'autre
 * @param point1 Premier point
 * @param point2 Second point
 * @param radiusInMeters Distance maximale en mètres
 */
export const arePointsNearby = (
  point1: GeoCoordinates, 
  point2: GeoCoordinates, 
  radiusInMeters: number = 100
): boolean => {
  const distance = calculateDistance(
    point1.latitude, 
    point1.longitude, 
    point2.latitude, 
    point2.longitude
  );
  return distance <= radiusInMeters;
};

/**
 * Arrondit des coordonnées à une précision donnée
 */
export const roundCoordinates = (
  coords: GeoCoordinates, 
  precision: number = 6
): GeoCoordinates => {
  const factor = Math.pow(10, precision);
  return {
    latitude: Math.round(coords.latitude * factor) / factor,
    longitude: Math.round(coords.longitude * factor) / factor,
  };
};

/**
 * Calcule le centre d'un groupe de points
 */
export const calculateCenterPoint = (points: GeoCoordinates[]): GeoCoordinates => {
  if (!points.length) {
    // Coordonnées par défaut centrées sur Conakry, Guinée
    return { latitude: 9.641185, longitude: -13.578401 };
  }
  
  const sum = points.reduce(
    (acc, point) => ({
      latitude: acc.latitude + point.latitude,
      longitude: acc.longitude + point.longitude,
    }),
    { latitude: 0, longitude: 0 }
  );
  
  return {
    latitude: sum.latitude / points.length,
    longitude: sum.longitude / points.length,
  };
};

/**
 * Calcule une région qui englobe tous les points avec une marge
 * Utile pour MapView.fitToCoordinates
 */
export const calculateRegion = (
  points: GeoCoordinates[], 
  paddingPercent: number = 0.1
): {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
} => {
  if (!points.length) {
    // Région par défaut centrée sur Conakry avec un zoom raisonnable
    return {
      latitude: 9.641185,
      longitude: -13.578401,
      latitudeDelta: 0.1,
      longitudeDelta: 0.1,
    };
  }

  // Trouver les limites min/max
  let minLat = points[0].latitude;
  let maxLat = points[0].latitude;
  let minLng = points[0].longitude;
  let maxLng = points[0].longitude;

  points.forEach(point => {
    minLat = Math.min(minLat, point.latitude);
    maxLat = Math.max(maxLat, point.latitude);
    minLng = Math.min(minLng, point.longitude);
    maxLng = Math.max(maxLng, point.longitude);
  });

  // Calculer le centre
  const midLat = (minLat + maxLat) / 2;
  const midLng = (minLng + maxLng) / 2;

  // Calculer les deltas avec padding
  const latDelta = (maxLat - minLat) * (1 + paddingPercent);
  const lngDelta = (maxLng - minLng) * (1 + paddingPercent);

  return {
    latitude: midLat,
    longitude: midLng,
    latitudeDelta: Math.max(latDelta, 0.01), // Minimum zoom
    longitudeDelta: Math.max(lngDelta, 0.01), // Minimum zoom
  };
};
