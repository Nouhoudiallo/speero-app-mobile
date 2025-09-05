-- 🔍 SCRIPT DE DIAGNOSTIC - Création d'utilisateurs
-- À exécuter dans Supabase SQL Editor pour diagnostiquer les problèmes

-- 1. Vérifier l'état RLS de la table user_stats
SELECT 
    schemaname, 
    tablename, 
    rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE tablename = 'user_stats';

-- 2. Lister les politiques RLS actuelles pour user_stats
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'user_stats';

-- 3. Tester l'insertion directe (sans auth.uid())
-- ⚠️ ATTENTION: Cette insertion échouera si RLS est mal configuré
DO $$
BEGIN
    INSERT INTO user_stats (
        user_id,
        total_reports,
        total_confirmations,
        recent_reports,
        rank_position,
        user_level,
        badges,
        points,
        streak_days
    ) VALUES (
        'test_user_' || extract(epoch from now()),
        0,
        0,
        0,
        1,
        1,
        '[]'::jsonb,
        0,
        0
    );
    RAISE NOTICE 'Test insertion réussie - RLS fonctionne correctement';
    
    -- Nettoyer le test
    DELETE FROM user_stats WHERE user_id LIKE 'test_user_%';
    
EXCEPTION WHEN others THEN
    RAISE NOTICE 'ERREUR RLS détectée: %', SQLERRM;
END $$;

-- 4. Lister les utilisateurs récents et leurs statistiques
SELECT 
    u.id,
    u.first_name,
    u.last_name,
    u.email,
    u.created_at as user_created,
    us.user_id as has_stats,
    us.created_at as stats_created
FROM users u
LEFT JOIN user_stats us ON u.id = us.user_id
ORDER BY u.created_at DESC
LIMIT 10;

-- 5. Compter les utilisateurs sans statistiques
SELECT 
    'Utilisateurs sans statistiques' as probleme,
    COUNT(*) as nombre
FROM users u
LEFT JOIN user_stats us ON u.id = us.user_id
WHERE us.user_id IS NULL;

-- 6. Vérifier les contraintes FK
SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND tc.table_name = 'user_stats';

-- 7. Vérifier la structure de la table users
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'users'
ORDER BY ordinal_position;

-- 8. Tester l'auth context (sera null avec Clerk)
SELECT 
    auth.uid() as "Auth UID (sera null avec Clerk)",
    current_user as "Current DB User",
    session_user as "Session User";
