# Système de Synchronisation Automatique Speero

## Vue d'ensemble

Le système de synchronisation automatique permet de synchroniser les données entre tous les appareils utilisant le même compte utilisateur. Les données sont stockées localement (SQLite) et synchronisées avec un serveur cloud (Supabase).

## Fonctionnalités

### ✅ Synchronisation automatique
- **Au démarrage de l'app** : Synchronisation après connexion de l'utilisateur
- **Retour en premier plan** : Synchronisation quand l'app redevient active
- **Synchronisation périodique** : Toutes les 5 minutes si l'app est active
- **Bidirectionnelle** : Envoie les données locales ET récupère les données cloud

### ✅ Gestion des conflits
- Synchronisation en plusieurs étapes pour éviter les conflits
- Priorité aux données les plus récentes (timestamp)
- Gestion des doublons par clés uniques

### ✅ Interface utilisateur
- Indicateur de statut dans l'en-tête de l'app
- Indicateur détaillé dans la page profil
- Messages de statut informatifs

### ✅ Robustesse
- Gestion des erreurs réseau
- Mode hors-ligne intelligent
- Retry automatique en cas d'échec

## Architecture

### Composants principaux

1. **`useAutoSync`** : Hook principal qui gère la synchronisation automatique
2. **`SupabaseService`** : Service de communication avec le cloud
3. **`AutoSyncIndicator`** : Composant d'interface pour afficher le statut
4. **Configuration** : Constantes pour personnaliser le comportement

### Flux de synchronisation

```
1. App Start → Sync FROM cloud (récupérer nouvelles données)
2. Send TO cloud (envoyer données locales)  
3. Final sync FROM cloud (récupérer dernières données)
```

## Configuration

Les paramètres de synchronisation se trouvent dans `src/config/syncConfig.ts` :

```typescript
export const SYNC_CONFIG = {
  INITIAL_SYNC_DELAY: 1000,        // Délai sync initiale (1 sec)
  PERIODIC_SYNC_INTERVAL: 300000,  // Sync périodique (5 min)
  MIN_SYNC_INTERVAL: 30000,        // Minimum entre syncs (30 sec)
  FOREGROUND_SYNC_DELAY: 500,      // Délai sync retour premier plan
  REPORTS_BATCH_SIZE: 5,           // Taille des lots
}
```

## Usage dans les composants

### Indicateur simple
```tsx
import AutoSyncIndicator from '../src/components/AutoSyncIndicator';

<AutoSyncIndicator compact={true} showButton={false} />
```

### Indicateur complet avec bouton
```tsx
<AutoSyncIndicator showButton={true} />
```

### Hook pour contrôle avancé
```tsx
import { useAutoSync } from '../src/hooks/useAutoSync';

const { 
  isReady, 
  isSyncing, 
  error, 
  forceSync,
  getSyncDetails 
} = useAutoSync();
```

## Types de données synchronisées

### Signalements (Reports)
- Signalements de circulation créés par l'utilisateur
- Synchronisation bidirectionnelle entre appareils
- Gestion des conflits par timestamp

### Données utilisateur (Users)
- Profil utilisateur (nom, email, etc.)
- Points et niveau
- Préférences de l'app

## Sécurité

- Authentication gérée par Clerk
- Communication sécurisée avec Supabase
- Isolation des données par utilisateur (RLS)

## Debug et Monitoring

### Logs console
Les actions de synchronisation sont loggées avec des préfixes :
- 🔄 : Sync en cours
- ✅ : Sync réussie  
- ❌ : Erreur de sync
- 📤 : Upload vers cloud
- 📥 : Download depuis cloud

### Composant de test
Le composant `TestSyncButton` permet de tester manuellement la synchronisation.

## Limitations actuelles

- Synchronisation des images limitée (stockage cloud requis)
- Pas de synchronisation en temps réel (websockets)
- Conflits complexes non gérés (édition simultanée)

## Évolutions futures

- [ ] Synchronisation en temps réel avec websockets
- [ ] Stockage cloud pour les images
- [ ] Compression des données pour réduire la bande passante  
- [ ] Synchronisation différentielle (delta sync)
- [ ] Résolution avancée des conflits

## Résolution des problèmes

### L'app ne synchronise pas
1. Vérifier la connexion internet
2. Vérifier l'authentification utilisateur
3. Consulter les logs console
4. Forcer une synchronisation manuelle

### Données manquantes
1. Vérifier la dernière synchronisation dans le profil
2. Forcer une synchronisation
3. Redémarrer l'application

### Erreurs fréquentes
- `No user signed in` : L'utilisateur n'est pas connecté
- `Network error` : Problème de connexion
- `Sync timeout` : La synchronisation a pris trop de temps
