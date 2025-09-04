/**
 * Générateur d'UUID v4 simple et compatible avec React Native
 * Utilisé pour créer des IDs uniques compatibles avec Supabase
 */

/**
 * Génère un UUID v4 valide
 * Compatible avec les contraintes UUID de Supabase
 */
export function generateUUID(): string {
  // Méthode simple et efficace pour React Native
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Valide qu'une chaîne est un UUID v4 valide
 */
export function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * Convertit un ID local (entier) en UUID si nécessaire
 * Utilisé pour la migration des anciennes données
 */
export function ensureUUID(id: string | number): string {
  const idStr = id.toString();
  
  // Si c'est déjà un UUID valide, on le retourne
  if (isValidUUID(idStr)) {
    return idStr;
  }
  
  // Sinon, on génère un nouveau UUID
  // Note: dans une vraie migration, on voudrait mapper
  // les anciens IDs vers des UUIDs fixes
  return generateUUID();
}

/**
 * Crée un UUID déterministe basé sur une graine
 * Utile pour la migration des données existantes
 */
export function generateDeterministicUUID(seed: string): string {
  // Fonction de hash simple
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  
  // Convertir le hash en UUID v4
  const hashStr = Math.abs(hash).toString(16).padStart(8, '0');
  const uuid = `${hashStr.slice(0, 8)}-${hashStr.slice(0, 4)}-4${hashStr.slice(1, 4)}-8${hashStr.slice(2, 5)}-${hashStr.slice(0, 12)}`;
  
  return uuid;
}

export default {
  generateUUID,
  isValidUUID,
  ensureUUID,
  generateDeterministicUUID
};
