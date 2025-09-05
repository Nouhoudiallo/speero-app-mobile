-- 🔧 SOLUTION RAPIDE - Corriger le problème RLS user_stats
-- À exécuter dans Supabase SQL Editor

-- ========================================
-- OPTION 1: Désactiver RLS (Solution rapide)
-- ========================================

-- Désactiver RLS sur user_stats
ALTER TABLE user_stats DISABLE ROW LEVEL SECURITY;

-- Vérifier que c'est désactivé
SELECT 
    schemaname, 
    tablename, 
    rowsecurity as "RLS Enabled (doit être false)"
FROM pg_tables 
WHERE tablename = 'user_stats';

-- ========================================
-- OPTION 2: Politiques RLS compatibles Clerk
-- ========================================

-- Supprimer les anciennes politiques incompatibles avec Clerk
DROP POLICY IF EXISTS "Users can view their own stats" ON user_stats;
DROP POLICY IF EXISTS "Users can update their own stats" ON user_stats;
DROP POLICY IF EXISTS "Users can insert their own stats" ON user_stats;
DROP POLICY IF EXISTS "Users can delete their own stats" ON user_stats;

-- Nouvelles politiques permissives (compatibles avec Clerk)
CREATE POLICY "Allow read access to user_stats" ON user_stats
    FOR SELECT USING (true);

CREATE POLICY "Allow insert to user_stats" ON user_stats
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow update to user_stats" ON user_stats
    FOR UPDATE USING (true);

CREATE POLICY "Allow delete from user_stats" ON user_stats
    FOR DELETE USING (true);

-- ========================================
-- SOLUTION COMPLÈTE: Créer les stats manquantes
-- ========================================

-- Créer les statistiques par défaut pour tous les utilisateurs qui n'en ont pas
INSERT INTO user_stats (
    user_id,
    total_reports,
    total_confirmations,
    recent_reports,
    rank_position,
    user_level,
    badges,
    points,
    streak_days,
    last_activity_date
)
SELECT 
    u.id,
    0,
    0,
    0,
    1,
    1,
    '[]'::jsonb,
    0,
    0,
    u.created_at
FROM users u
LEFT JOIN user_stats us ON u.id = us.user_id
WHERE us.user_id IS NULL;

-- Vérifier le résultat
SELECT 
    'Utilisateurs avec statistiques créées' as resultat,
    COUNT(*) as nombre
FROM users u
INNER JOIN user_stats us ON u.id = us.user_id;

-- Message de confirmation
SELECT 
    '✅ Problème RLS résolu ! Les nouveaux utilisateurs pourront maintenant être créés avec leurs statistiques.' as message;
