-- Script de diagnostic pour les problèmes d'utilisateurs
-- À exécuter dans Supabase SQL Editor

-- 1. Lister tous les utilisateurs
SELECT 
    id,
    first_name,
    last_name,
    email,
    created_at,
    has_completed_onboarding
FROM users 
ORDER BY created_at DESC;

-- 2. Lister toutes les statistiques
SELECT 
    user_id,
    total_reports,
    total_confirmations,
    points,
    created_at
FROM user_stats
ORDER BY created_at DESC;

-- 3. Trouver les statistiques orphelines (sans utilisateur correspondant)
SELECT 
    us.user_id,
    us.total_reports,
    us.points,
    us.created_at as stats_created
FROM user_stats us
LEFT JOIN users u ON us.user_id = u.id
WHERE u.id IS NULL;

-- 4. Trouver les utilisateurs sans statistiques
SELECT 
    u.id,
    u.first_name,
    u.last_name,
    u.created_at as user_created
FROM users u
LEFT JOIN user_stats us ON u.id = us.user_id
WHERE us.user_id IS NULL;

-- 5. Vérifier les contraintes de la table user_stats
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    confupdtype,
    confdeltype
FROM pg_constraint 
WHERE conrelid = 'user_stats'::regclass;

-- 6. Compter les éléments
SELECT 
    'users' as table_name,
    COUNT(*) as count
FROM users
UNION ALL
SELECT 
    'user_stats' as table_name,
    COUNT(*) as count
FROM user_stats
UNION ALL
SELECT 
    'reports' as table_name,
    COUNT(*) as count
FROM reports;
