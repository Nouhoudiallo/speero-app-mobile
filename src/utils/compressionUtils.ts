import Logger from './logger';
/**
 * Utilitaires pour compresser/décompresser des données
 * Utile pour économiser de l'espace dans la base de données
 */

/**
 * Compresse un objet en une chaîne compacte
 * @param data L'objet à compresser
 * @returns Une chaîne base64 compressée
 */
export const compressData = (data: any): string => {
  try {
    // Convertir en chaîne JSON
    const jsonString = JSON.stringify(data);
    
    // Encoder en base64 pour stockage sécurisé
    return btoa(jsonString);
  } catch (error) {
    Logger.error('Erreur de compression:', error);
    return '';
  }
};

/**
 * Décompresse une chaîne en objet
 * @param compressedString La chaîne base64 à décompresser
 * @returns L'objet décompressé ou null en cas d'erreur
 */
export const decompressData = <T = any>(compressedString: string): T | null => {
  try {
    if (!compressedString) return null;
    
    // Décoder le base64
    const jsonString = atob(compressedString);
    
    // Parser le JSON
    return JSON.parse(jsonString) as T;
  } catch (error) {
    Logger.error('Erreur de décompression:', error);
    return null;
  }
};

/**
 * Compression optimisée pour les tableaux de coordonnées
 * Format: lat1,lon1;lat2,lon2;lat3,lon3...
 */
export const compressCoordinates = (
  coordinates: Array<{ latitude: number; longitude: number }>
): string => {
  try {
    return coordinates
      .map(coord => `${coord.latitude.toFixed(6)},${coord.longitude.toFixed(6)}`)
      .join(';');
  } catch (error) {
    Logger.error('Erreur de compression des coordonnées:', error);
    return '';
  }
};

/**
 * Décompression de coordonnées
 */
export const decompressCoordinates = (
  compressedCoords: string
): Array<{ latitude: number; longitude: number }> => {
  try {
    if (!compressedCoords) return [];
    
    return compressedCoords.split(';').map(pair => {
      const [lat, lng] = pair.split(',').map(Number);
      return { latitude: lat, longitude: lng };
    });
  } catch (error) {
    Logger.error('Erreur de décompression des coordonnées:', error);
    return [];
  }
};

/**
 * Calcule la taille en octets d'une chaîne
 */
export const getStringByteSize = (str: string): number => {
  return new TextEncoder().encode(str).length;
};
