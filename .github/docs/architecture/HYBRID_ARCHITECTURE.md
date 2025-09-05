# Architecture Hybride Drizzle + Supabase

## Problème Résolu

L'application rencontrait une erreur persistante :
```
ERROR invalid input syntax for type uuid: "9"
```

Cette erreur provenait du conflit entre :
- **Base locale SQLite** : Utilise des entiers auto-incrémentés (1, 2, 3...)
- **Base cloud Supabase** : Attend des UUIDs (format xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx)

## Solution Architecture Hybride

### 🎯 Objectif
Utiliser des UUIDs natifs dès la création pour éliminer complètement les conflits d'ID.

### 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   React Native  │    │   Drizzle ORM    │    │    Supabase     │
│                 │    │                  │    │                 │
│  ┌───────────┐  │    │  ┌─────────────┐ │    │  ┌─────────────┐ │
│  │ Composant │──┼────┼──│   Schema    │─┼────┼──│   Tables    │ │
│  └───────────┘  │    │  │  (UUIDs)    │ │    │  │  (UUIDs)    │ │
│                 │    │  └─────────────┘ │    │  └─────────────┘ │
│  ┌───────────┐  │    │                  │    │                 │
│  │   Hooks   │──┼────┼──┐ DrizzleService│ │    │     API       │ │
│  └───────────┘  │    │  └──────────────┘ │    │                 │
│                 │    │                  │    │                 │
│  ┌───────────┐  │    │  ┌─────────────┐ │    │                 │
│  │ Services  │──┼────┼──│   SQLite    │ │    │                 │
│  └───────────┘  │    │  │  (locale)   │ │    │                 │
└─────────────────┘    │  └─────────────┘ │    │                 │
                       └──────────────────┘    └─────────────────┘
```

### 🗂️ Structure des Fichiers

```
src/
├── db/
│   ├── schema.ts              # Schema Drizzle avec UUIDs
│   ├── drizzleService.ts      # Service CRUD avec UUIDs natifs
│   └── database.ts            # Configuration Drizzle
├── services/
│   ├── hybridConfirmationService.ts    # Service confirmations UUID-safe
│   └── hybridMigrationService.ts       # Migration vers UUIDs
├── hooks/
│   └── useHybridConfirmations.ts       # Hook React pour confirmations
├── utils/
│   └── uuidGenerator.ts                # Génération et validation UUIDs
└── components/
    ├── HybridMigrationManager.tsx      # Interface migration
    └── HybridReportsExample.tsx        # Exemple d'utilisation
```

## 🔄 Migration

### Étapes de Migration

1. **Sauvegarde** : Sauvegarde automatique des données existantes
2. **Conversion** : Conversion des rapports existants vers UUIDs
3. **Mapping** : Création d'un mapping ancien ID → nouveau UUID
4. **Migration confirmations** : Conversion des confirmations existantes
5. **Validation** : Vérification de l'intégrité des données

### Exemple de Migration

```typescript
// Ancien système (problématique)
const reportId = 9; // Integer
await confirmReport(reportId); // ❌ "invalid input syntax for type uuid: \"9\""

// Nouveau système (hybride)
const reportId = "550e8400-e29b-41d4-a716-446655440000"; // UUID
await confirmReport(reportId); // ✅ Fonctionne parfaitement
```

## 🛠️ Utilisation

### 1. Service Hybride de Confirmation

```typescript
import HybridConfirmationService from '../services/hybridConfirmationService';

// Confirmer un rapport (UUID natif, pas d'erreur)
const success = await HybridConfirmationService.confirmReport(reportId, userId);
```

### 2. Hook React

```typescript
import useHybridConfirmations from '../hooks/useHybridConfirmations';

const { confirmReport, isConfirmed, getConfirmationCount } = useHybridConfirmations();

// Dans le composant
const handleConfirm = async () => {
  const success = await confirmReport(reportId);
  if (success) {
    console.log('Rapport confirmé !');
  }
};
```

### 3. Service Drizzle

```typescript
import DrizzleService from '../db/drizzleService';

// Créer un rapport avec UUID natif
const report = await DrizzleService.createReport({
  id: generateUUID(), // UUID généré automatiquement
  title: 'Mon rapport',
  description: 'Description...',
  // ...
});
```

## 🔧 Configuration

### Schema Drizzle

```typescript
export const reports = sqliteTable('reports', {
  id: text('id').primaryKey(), // UUID en tant que texte
  title: text('title').notNull(),
  description: text('description'),
  user_id: text('user_id').notNull(),
  created_at: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  // ...
});
```

### Service de Migration

```typescript
// Vérifier si la migration est nécessaire
const needsMigration = !(await HybridMigrationService.isMigrationCompleted());

if (needsMigration) {
  const report = await HybridMigrationService.performMigration();
  console.log(`Migration terminée: ${report.reportsCreated} rapports migrés`);
}
```

## ✅ Avantages

### 1. Élimination des Erreurs UUID
- ❌ Avant : `"invalid input syntax for type uuid: \"9\""`
- ✅ Après : Synchronisation transparente avec Supabase

### 2. Consistance des Données
- Même format d'ID partout (UUIDs)
- Plus de conversion nécessaire
- Synchronisation fiable

### 3. Scalabilité
- IDs uniques globalement
- Pas de conflit entre appareils
- Distribution facilitée

### 4. Développement
- API simple et cohérente
- Migration automatique
- Rétrocompatibilité

## 🚀 Déploiement

### 1. Activer la Migration

Ajoutez le composant de migration dans vos paramètres :

```typescript
import HybridMigrationManager from '../components/HybridMigrationManager';

// Dans Settings.tsx
<Modal visible={showMigrationManager}>
  <HybridMigrationManager />
</Modal>
```

### 2. Utiliser les Nouveaux Services

Remplacez progressivement les anciens services :

```typescript
// ❌ Ancien (problématique)
import { useReportConfirmations } from './useReportConfirmations';

// ✅ Nouveau (hybride)  
import useHybridConfirmations from './useHybridConfirmations';
```

### 3. Tester l'Integration

```typescript
// Tester la création avec UUID
const testReport = await DrizzleService.createReport({
  type: 'incident',
  title: 'Test UUID',
  // ... autres champs
});

console.log(`Rapport créé avec UUID: ${testReport.id}`);

// Tester la confirmation
const success = await HybridConfirmationService.confirmReport(testReport.id, userId);
console.log(`Confirmation réussie: ${success}`);
```

## 📊 Monitoring

### Vérification du Statut

```typescript
const status = await HybridMigrationService.getMigrationStatus();
console.log('Migration terminée:', status.completed);
console.log('Mappings créés:', status.mappingsCount);

const stats = await HybridConfirmationService.getSyncStats(userId);
console.log('Confirmations synchronisées:', stats.synced);
console.log('En attente:', stats.pending);
```

## 🛡️ Sécurité

### Validation UUID

```typescript
import { isValidUUID } from '../utils/uuidGenerator';

if (!isValidUUID(reportId)) {
  throw new Error(`ID invalide: ${reportId}`);
}
```

### Sauvegarde Automatique

Le service de migration crée automatiquement une sauvegarde complète avant toute modification des données.

## 🔍 Debug

### Logs Détaillés

```
🔄 Service de confirmation hybride initialisé
✅ Rapport 550e8400-e29b-41d4-a716-446655440000 confirmé avec succès
🌐 Synchronisation cloud pour 550e8400-e29b-41d4-a716-446655440000...
✅ Confirmation synchronisée vers Supabase: 550e8400-e29b-41d4-a716-446655440000
```

### Tests de Validation

```typescript
// Vérifier qu'aucune erreur UUID n'est générée
const reportId = generateUUID();
const success = await HybridConfirmationService.confirmReport(reportId, userId);
assert(success, 'La confirmation devrait réussir avec un UUID valide');
```

---

## 🎉 Résultat Final

✅ **Plus d'erreurs UUID**  
✅ **Synchronisation fiable**  
✅ **Architecture cohérente**  
✅ **Migration transparente**  
✅ **Performance optimisée**

L'architecture hybride résout définitivement le problème persistant d'incompatibilité entre SQLite (entiers) et Supabase (UUIDs) en utilisant des UUIDs natifs dès la création des données.
