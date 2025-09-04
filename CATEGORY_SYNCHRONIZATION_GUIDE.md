# 🏷️ Guide des Catégories de Signalements - Mise à Jour

## 🎯 Problème résolu

Le formulaire de création de signalements utilisait des catégories génériques qui ne correspondaient pas aux catégories stockées dans la base de données cloud Supabase.

### **Avant (Problématique)**
```typescript
// Catégories génériques dans le formulaire
const categories = [
  { id: '1', name: 'Infrastructure' },
  { id: '2', name: 'Sécurité' },
  { id: '3', name: 'Environnement' },
  { id: '4', name: 'Transport' },
  { id: '5', name: 'Services publics' }
];

// Mais dans le code, on utilisait:
category_id: 'traffic_jam' // ❌ Incohérence !
```

### **Après (Cohérent)**
```typescript
// Catégories spécifiques au trafic et cohérentes avec la DB
const categories = [
  { id: 'traffic_jam', name: '🚗 Embouteillage' },
  { id: 'accident', name: '⚠️ Accident' },
  { id: 'road_closure', name: '🚧 Route fermée' },
  // ... toutes les vraies catégories
];
```

## ✅ **Solutions implémentées**

### 1. **Utilitaire centralisé** (`src/utils/categoryUtils.ts`)
- Liste complète des catégories avec métadonnées
- Fonctions helper pour affichage cohérent
- Validation et mapping legacy

### 2. **Formulaire mis à jour** (`src/components/CloudCreateReportForm.tsx`)
- Catégories spécifiques au trafic
- IDs cohérents avec la base de données
- Interface utilisateur avec emojis et descriptions

### 3. **Affichage cohérent** (pages Reports et Carte)
- Utilisation des noms de catégories avec emojis
- Couleurs spécifiques par catégorie
- Mapping automatique des anciens types

## 🏷️ **Catégories disponibles**

| ID | Nom | Emoji | Description | Couleur |
|---|---|---|---|---|
| `traffic_jam` | Embouteillage | 🚗 | Circulation dense ou bloquée | Rouge |
| `accident` | Accident | ⚠️ | Accident de la circulation | Rouge foncé |
| `road_closure` | Route fermée | 🚧 | Route fermée temporairement | Orange |
| `construction` | Travaux | 🏗️ | Travaux de construction | Orange foncé |
| `pothole` | Nid de poule | 🕳️ | Trou dans la chaussée | Gris |
| `broken_traffic_light` | Feu cassé | 🚦 | Feu de signalisation en panne | Orange |
| `flooding` | Inondation | 🌊 | Route inondée | Bleu |
| `vehicle_breakdown` | Panne véhicule | 🔧 | Véhicule en panne | Violet |
| `road_damage` | Route endommagée | 🛣️ | Dégâts sur la chaussée | Gris foncé |
| `hazard` | Danger général | ⚡ | Autre danger | Rouge |

## 🛠️ **Utilisation**

### **Dans un composant**
```typescript
import { getCategoryDisplayName, getCategoryColor } from '../utils/categoryUtils';

// Afficher le nom avec emoji
const categoryName = getCategoryDisplayName('traffic_jam'); // "🚗 Embouteillage"

// Obtenir la couleur
const color = getCategoryColor('accident'); // "#DC2626"
```

### **Dans un formulaire**
```typescript
import { getCategoriesForPicker } from '../utils/categoryUtils';

const categories = getCategoriesForPicker();
// Retourne: [{ label: "🚗 Embouteillage", value: "traffic_jam", description: "..." }, ...]
```

### **Validation**
```typescript
import { isValidCategoryId } from '../utils/categoryUtils';

if (!isValidCategoryId(categoryId)) {
  console.error('Catégorie invalide:', categoryId);
}
```

## 🔄 **Migration automatique**

Le système gère automatiquement la migration des anciennes catégories :

```typescript
import { mapLegacyCategory } from '../utils/categoryUtils';

// Ancien système numérique
const newCategory = mapLegacyCategory('1'); // -> 'construction'
const newCategory2 = mapLegacyCategory('4'); // -> 'traffic_jam'

// Ancien système textuel
const newCategory3 = mapLegacyCategory('infrastructure'); // -> 'construction'
```

## 📊 **Impact sur les données**

### **Type Report mis à jour**
```typescript
export interface Report {
  id: string;
  type: string; // ← Maintenu pour compatibilité
  category_id?: string; // ← Nouveau champ cohérent
  description: string;
  // ... autres champs
}
```

### **Service de synchronisation**
- Conversion automatique `CloudReport` → `Report`
- Mapping des champs `category_id` ↔ `type`
- Compatibilité ascendante préservée

## 🎨 **Interface utilisateur**

### **Affichage dans la liste**
- **Avant** : "Transport" (générique)
- **Après** : "🚗 Embouteillage" (spécifique et visuel)

### **Formulaire de création**
- Sélecteur avec emojis et descriptions
- Catégories pertinentes pour le trafic
- Validation temps réel

### **Carte interactive**
- Marqueurs colorés selon la catégorie
- Tooltips avec noms complets
- Filtrage par catégorie (futur)

## 🔧 **Fichiers modifiés**

1. **`src/utils/categoryUtils.ts`** ✨ Nouveau
   - Définitions centralisées des catégories
   - Fonctions utilitaires

2. **`src/components/CloudCreateReportForm.tsx`**
   - Catégories mises à jour
   - Utilisation des utilitaires

3. **`src/store/types.ts`**
   - Type `Report` étendu avec `category_id`

4. **`src/store/syncService.ts`**
   - Mapping amélioré CloudReport → Report

5. **`app/(tabs)/reports.tsx`**
   - Affichage des catégories avec emojis

6. **`app/(tabs)/carte.tsx`**
   - Utilisation des noms de catégories

## 🧪 **Tests recommandés**

### **Créer un signalement**
1. Aller dans Reports → Nouveau signalement
2. Sélectionner une catégorie (ex: "🚗 Embouteillage")
3. Vérifier que le signalement s'affiche correctement
4. Contrôler dans Supabase que `category_id = 'traffic_jam'`

### **Affichage cohérent**
1. Créer plusieurs signalements avec différentes catégories
2. Vérifier l'affichage dans la liste (Reports)
3. Vérifier l'affichage sur la carte
4. S'assurer que les emojis et couleurs sont cohérents

### **Migration legacy**
1. Si vous avez d'anciens signalements avec des IDs numériques
2. Vérifier qu'ils s'affichent correctement
3. Les nouveaux signalements doivent utiliser les nouveaux IDs

## 📈 **Avantages**

✅ **Cohérence** : Même vocabulaire dans toute l'app  
✅ **Lisibilité** : Catégories spécifiques avec emojis  
✅ **Maintenance** : Centralisation des définitions  
✅ **UX** : Interface plus claire et engageante  
✅ **Évolutivité** : Facile d'ajouter de nouvelles catégories  
✅ **Migration** : Compatibilité avec les données existantes  

---

**🎯 Résultat** : Les catégories dans le formulaire correspondent maintenant exactement à celles stockées dans la base de données cloud, avec une interface utilisateur améliorée et une maintenance simplifiée.
