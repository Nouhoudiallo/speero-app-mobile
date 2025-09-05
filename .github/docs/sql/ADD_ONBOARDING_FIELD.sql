-- 🚀 SCRIPT POUR AJOUTER LE CHAMP ONBOARDING
-- À exécuter dans l'éditeur SQL de Supabase

-- Ajouter le champ has_completed_onboarding à la table users
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS has_completed_onboarding BOOLEAN DEFAULT FALSE;

-- Créer un index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_users_onboarding 
ON users(has_completed_onboarding);

-- Vérifier que le champ a été ajouté
SELECT 
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name = 'has_completed_onboarding';

-- Message de confirmation
SELECT 'Champ has_completed_onboarding ajouté avec succès!' AS message;

-- Optionnel: Marquer tous les utilisateurs existants comme ayant complété l'onboarding
-- (décommentez si vous voulez que seuls les nouveaux utilisateurs voient l'onboarding)
/*
UPDATE users 
SET has_completed_onboarding = TRUE 
WHERE has_completed_onboarding IS NULL OR has_completed_onboarding = FALSE;
*/
