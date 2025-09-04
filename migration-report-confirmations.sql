-- Script de migration pour corriger la table report_confirmations
-- À exécuter si vous avez des erreurs de colonnes manquantes

-- Étape 1: Sauvegarder les données existantes
CREATE TABLE IF NOT EXISTS report_confirmations_backup AS 
SELECT * FROM report_confirmations;

-- Étape 2: Supprimer l'ancienne table
DROP TABLE IF EXISTS report_confirmations;

-- Étape 3: Créer la nouvelle table avec toutes les colonnes nécessaires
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

-- Étape 4: Restaurer les données avec la nouvelle structure
INSERT INTO report_confirmations (
  id, report_id, user_id, confirmed_at, device_id, platform, 
  synced_to_cloud, sync_status, retry_count, created_at, updated_at
)
SELECT 
  id, report_id, user_id, confirmed_at, device_id, platform,
  COALESCE(synced_to_cloud, 0) as synced_to_cloud,
  CASE 
    WHEN COALESCE(synced_to_cloud, 0) = 1 THEN 'synced'
    ELSE 'pending'
  END as sync_status,
  0 as retry_count,
  COALESCE(created_at, datetime('now')) as created_at,
  datetime('now') as updated_at
FROM report_confirmations_backup;

-- Étape 5: Supprimer la sauvegarde
DROP TABLE report_confirmations_backup;

-- Vérification finale
SELECT 'Migration terminée - Nouvelle structure:' as message;
PRAGMA table_info(report_confirmations);
