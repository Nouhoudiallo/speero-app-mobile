# 🏪 Store Global Zustand - Guide d'utilisation

## 📋 Vue d'ensemble

Le store Zustand global gère toutes les données de l'application avec :
- ✅ **Mise à jour optimiste** : Les actions s'affichent immédiatement
- 🔄 **Synchronisation en arrière-plan** : Sync automatique avec le cloud
- 📱 **Mode hors ligne** : Fonctionne sans connexion
- 🔔 **Notifications** : Feedback utilisateur sur les actions
- 🔁 **Retry automatique** : Réessaye les actions échouées

## 🚀 Installation

Le store est déjà configuré avec :
- `zustand` - State management
- `@react-native-async-storage/async-storage` - Persistance
- `@react-native-community/netinfo` - Détection connectivité

## 🎯 Utilisation basique

### 1. Dans une page/composant

```tsx
import { useReports, useUserProfile, useSync } from '../src/hooks/useAppStore';

export default function MyComponent() {
  // Hook pour les rapports
  const { reports, isLoading, actions } = useReports();
  
  // Hook pour le profil utilisateur
  const { user, stats } = useUserProfile();
  
  // Hook pour la synchronisation
  const { isOnline, hasPendingActions } = useSync();

  // Créer un signalement (optimiste)
  const handleCreateReport = async () => {
    await actions.addReport({
      type: 'traffic_jam',
      description: 'Embouteillage',
      latitude: 48.8566,
      longitude: 2.3522,
      address: 'Paris, France',
      userId: user?.id || '',
      status: 'active',
      confirmations: 0, // Ajouté pour correspondre au type
    });
  };

  return (
    <View>
      {/* Votre UI */}
    </View>
  );
}
```

### 2. Initialisation de l'app

```tsx
// Dans _layout.tsx ou App.tsx
import { useApp } from '../src/hooks/useAppStore';
import NotificationOverlay from '../src/components/NotificationOverlay';
import SyncStatusIndicator from '../src/components/SyncStatusIndicator';

export default function Layout() {
  // Initialise automatiquement le store
  const { isLoading, isOnline } = useApp();

  return (
    <View>
      <NotificationOverlay />
      <SyncStatusIndicator />
      {/* Vos pages */}
    </View>
  );
}
```

## 🔧 Hooks disponibles

### `useReports()`
```tsx
const {
  reports,           // Liste des rapports
  isLoading,         // État de chargement
  isRefreshing,      // État de rafraîchissement
  selectedReport,    // Rapport sélectionné
  actions: {
    addReport,       // Créer un rapport
    updateReport,    // Modifier un rapport
    deleteReport,    // Supprimer un rapport
    confirmReport,   // Confirmer un rapport
    refresh,         // Rafraîchir les données
  }
} = useReports();
```

### `useUserProfile()`
```tsx
const {
  user,              // Données utilisateur
  stats,             // Statistiques utilisateur
  actions: {
    updateStats,     // Mettre à jour les stats
    setUser,         // Définir l'utilisateur
    fetchStats,      // Récupérer les stats
  }
} = useUserProfile();
```

### `useSync()`
```tsx
const {
  isOnline,          // État de la connexion
  hasPendingActions, // Actions en attente
  pendingActions,    // Liste des actions en attente
  lastSyncTime,      // Dernière synchronisation
  actions: {
    sync,            // Synchroniser manuellement
    forceSync,       // Forcer la synchronisation
  }
} = useSync();
```

### `useNotifications()`
```tsx
const {
  notifications,     // Liste des notifications
  actions: {
    add,             // Ajouter une notification
    remove,          // Supprimer une notification
    clear,           // Vider toutes les notifications
  }
} = useNotifications();
```

## 🎨 Composants UI

### NotificationOverlay
Affiche les notifications en overlay en haut de l'écran :
```tsx
import NotificationOverlay from '../src/components/NotificationOverlay';

// Dans votre layout principal
<NotificationOverlay />
```

### SyncStatusIndicator
Montre l'état de synchronisation :
```tsx
import SyncStatusIndicator from '../src/components/SyncStatusIndicator';

// Dans votre layout
<SyncStatusIndicator />
```

## 🔄 Flux de données

### 1. Action utilisateur
```
Utilisateur clique "Créer rapport"
↓
Store mis à jour immédiatement (optimiste)
↓
UI mise à jour instantanément
↓
Action ajoutée à la queue de sync
```

### 2. Synchronisation
```
Action en queue
↓
Tentative d'envoi au serveur
↓
Succès: Action supprimée de la queue
↓
Échec: Retry automatique (max 3 fois)
↓
Échec définitif: Notification d'erreur
```

## 🎯 Avantages

### ✅ **UX Optimale**
- Actions instantanées même hors ligne
- Pas d'attente pour l'utilisateur
- Feedback visuel immédiat

### 🔄 **Synchronisation robuste**
- Retry automatique
- Gestion des conflits
- Persistance des actions

### 📱 **Mode offline**
- Fonctionne sans connexion
- Synchronise au retour en ligne
- Données persistées localement

### 🔔 **Feedback utilisateur**
- Notifications de succès/erreur
- Indicateur d'état de sync
- Actions de récupération

## 🛠️ Configuration

Le store est configuré dans :
- `src/store/appStore.ts` - Store principal
- `src/store/types.ts` - Types TypeScript
- `src/store/syncService.ts` - Service de synchronisation
- `src/hooks/useAppStore.ts` - Hooks personnalisés

## 🔧 Personnalisation

Pour ajouter de nouvelles actions :

1. **Ajouter le type dans `types.ts`**
2. **Créer l'action dans `appStore.ts`**
3. **Implémenter la sync dans `syncService.ts`**
4. **Exposer via un hook dans `useAppStore.ts`**

---

🎉 **Le store est maintenant opérationnel !** 
Votre app bénéficie d'une expérience utilisateur optimale avec sync en arrière-plan.
