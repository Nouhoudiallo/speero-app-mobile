# 🛠️ Solution - Erreur "sync_status column"

## ❌ Erreur Identifiée

```
Error: table report_confirmations has no column named sync_status
```

**Cause :** La base de données locale utilise l'ancienne structure de table, mais le code utilise la nouvelle structure V2 avec les colonnes `sync_status`, `retry_count`, et `updated_at`.

## ✅ Solutions Disponibles

### **Solution Automatique (Recommandée)**

1. **Ouvrir l'app et aller dans Paramètres**
2. **Appuyer sur "Diagnostic de synchronisation"**
3. **Appuyer sur "📋 Vérifier Structure Base"** pour voir l'état actuel
4. **Appuyer sur "⚠️ Migrer Base de Données"** pour corriger automatiquement

### **Solution Manuelle (Avancée)**

Si vous préférez une approche manuelle :

```sql
-- Exécuter le fichier migration-report-confirmations.sql
-- Ou utiliser les commandes suivantes dans votre outil SQL :

-- 1. Sauvegarder
CREATE TABLE report_confirmations_backup AS SELECT * FROM report_confirmations;

-- 2. Recréer la table
DROP TABLE report_confirmations;
CREATE TABLE report_confirmations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  confirmed_at TEXT NOT NULL DEFAULT (datetime('now')),
  device_id TEXT,
  platform TEXT,
  synced_to_cloud INTEGER NOT NULL DEFAULT 0,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(report_id, user_id)
);

-- 3. Restaurer les données avec la nouvelle structure
INSERT INTO report_confirmations (
  report_id, user_id, confirmed_at, device_id, platform,
  synced_to_cloud, sync_status, retry_count, created_at, updated_at
)
SELECT 
  report_id, user_id, confirmed_at, device_id, platform,
  COALESCE(synced_to_cloud, 0),
  CASE WHEN COALESCE(synced_to_cloud, 0) = 1 THEN 'synced' ELSE 'pending' END,
  0, COALESCE(created_at, datetime('now')), datetime('now')
FROM report_confirmations_backup;

-- 4. Nettoyer
DROP TABLE report_confirmations_backup;
```

## 🔍 Vérification Post-Migration

Après la migration, vérifiez que :

1. ✅ **Plus d'erreur "sync_status column"**
2. ✅ **Confirmations fonctionnent normalement**
3. ✅ **Données préservées** (anciennes confirmations intactes)
4. ✅ **Nouvelle structure** compatible avec V2

### **Commandes de Vérification :**

```sql
-- Voir la structure de la table
PRAGMA table_info(report_confirmations);

-- Compter les confirmations
SELECT COUNT(*) FROM report_confirmations;

-- Voir la répartition des statuts
SELECT sync_status, COUNT(*) FROM report_confirmations GROUP BY sync_status;
```

## 📊 Structure Avant/Après

### **Avant (V1) :**
- `synced_to_cloud INTEGER` (0/1)
- Pas de gestion des retry
- Pas de suivi détaillé

### **Après (V2) :**
- `sync_status TEXT` ('pending', 'synced', 'failed')
- `retry_count INTEGER` (nombre de tentatives)
- `updated_at TEXT` (horodatage des modifications)
- **+ Rétrocompatibilité** avec `synced_to_cloud`

## 🚨 Sauvegardes Automatiques

La migration automatique :
- ✅ **Sauvegarde** vos données avant toute modification
- ✅ **Restaure** automatiquement en cas d'erreur
- ✅ **Préserve** toutes les confirmations existantes
- ✅ **Log** détaillé de toutes les étapes

## 💡 Conseils

1. **Toujours faire la migration** quand cette erreur apparaît
2. **Vérifier la structure** avant et après la migration
3. **Tester les confirmations** après migration
4. **Les données sont préservées** - pas de perte

---

**Statut :** 🟢 **Solution prête** - Utilisez l'outil de migration automatique dans les Paramètres > Diagnostic de synchronisation.
