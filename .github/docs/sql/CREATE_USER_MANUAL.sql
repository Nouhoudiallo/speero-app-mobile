-- Script pour créer manuellement l'utilisateur manquant
-- À exécuter dans Supabase SQL Editor

-- Insérer l'utilisateur manuellement
INSERT INTO users (
    id,
    first_name,
    last_name,
    email,
    image_url,
    phone_number,
    created_at,
    updated_at
) VALUES (
    'user_326XH9y4bEF8jxlio1p9xVAJpKK',
    'Utilisateur',
    'Test',
    'test@example.com',
    null,
    null,
    NOW(),
    NOW()
)
ON CONFLICT (id) DO UPDATE SET
    updated_at = NOW();

-- Vérifier que l'utilisateur a été créé
SELECT * FROM users WHERE id = 'user_326XH9y4bEF8jxlio1p9xVAJpKK';

-- Créer aussi les statistiques par défaut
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
) VALUES (
    'user_326XH9y4bEF8jxlio1p9xVAJpKK',
    0,
    0,
    0,
    1,
    1,
    '[]'::jsonb,
    0,
    0,
    NOW()
)
ON CONFLICT (user_id) DO UPDATE SET
    updated_at = NOW();

-- Vérifier que les statistiques ont été créées
SELECT * FROM user_stats WHERE user_id = 'user_326XH9y4bEF8jxlio1p9xVAJpKK';
