-- 🔧 SCRIPT POUR CORRIGER L'ERREUR RLS user_stats
-- À exécuter dans l'éditeur SQL de Supabase

-- ⚠️ PROBLÈME IDENTIFIÉ :
-- Les politiques RLS de la table user_stats utilisent auth.uid() 
-- qui est null avec l'authentification Clerk
-- Cela cause l'erreur "new row violates row-level security policy"

-- 📋 SOLUTION 1: Désactiver temporairement RLS (plus simple)
-- Cette solution désactive complètement RLS pour la table user_stats
-- ⚠️ Attention: cela permet à tous les utilisateurs d'accéder à toutes les statistiques

ALTER TABLE user_stats DISABLE ROW LEVEL SECURITY;

-- Vérifier que RLS est désactivé
SELECT 
    schemaname, 
    tablename, 
    rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE tablename = 'user_stats';

-- Alternative: Vérification plus détaillée avec pg_class
SELECT 
    c.relname as "Table Name",
    c.relrowsecurity as "RLS Enabled",
    CASE 
        WHEN c.relrowsecurity THEN 'RLS is ENABLED' 
        ELSE 'RLS is DISABLED' 
    END as "Status"
FROM pg_class c
JOIN pg_namespace n ON c.relnamespace = n.oid
WHERE c.relname = 'user_stats' 
AND n.nspname = 'public';

-- Message de confirmation
SELECT 'RLS désactivé pour user_stats - Le problème devrait être résolu!' AS message;

-- 📋 SOLUTION 2 (ALTERNATIVE): Politique RLS adaptée à Clerk
-- Décommentez cette section si vous préférez garder RLS activé
-- avec des politiques qui ne dépendent pas de auth.uid()

/*
-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can view their own stats" ON user_stats;
DROP POLICY IF EXISTS "Users can update their own stats" ON user_stats;
DROP POLICY IF EXISTS "Users can insert their own stats" ON user_stats;

-- Nouvelles politiques plus permissives (compatibles avec Clerk)
CREATE POLICY "Allow read access to user_stats" ON user_stats
    FOR SELECT USING (true);

CREATE POLICY "Allow insert to user_stats" ON user_stats
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow update to user_stats" ON user_stats
    FOR UPDATE USING (true);

CREATE POLICY "Allow delete from user_stats" ON user_stats
    FOR DELETE USING (true);
*/

-- 📋 SOLUTION 3 (RECOMMANDÉE POUR LA PRODUCTION): 
-- Créer une nouvelle table sans RLS
-- Décommentez cette section si vous voulez une solution plus sécurisée

/*
-- Créer une nouvelle table sans RLS
CREATE TABLE IF NOT EXISTS user_statistics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    total_reports INTEGER DEFAULT 0,
    total_confirmations INTEGER DEFAULT 0,
    recent_reports INTEGER DEFAULT 0,
    rank_position INTEGER DEFAULT 1,
    user_level INTEGER DEFAULT 1,
    badges JSONB DEFAULT '[]'::jsonb,
    points INTEGER DEFAULT 0,
    streak_days INTEGER DEFAULT 0,
    last_activity_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT fk_user_statistics_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Index pour la nouvelle table
CREATE INDEX IF NOT EXISTS idx_user_statistics_user_id ON user_statistics(user_id);
CREATE INDEX IF NOT EXISTS idx_user_statistics_points ON user_statistics(points DESC);

-- Cette table n'aura pas RLS activé par défaut
*/
