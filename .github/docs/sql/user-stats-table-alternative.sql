-- Alternative: Utiliser un nom différent pour éviter le conflit avec la vue existante
-- À exécuter dans Supabase SQL Editor

-- Créer la table persistent_user_stats (nom différent pour éviter le conflit)
CREATE TABLE IF NOT EXISTS persistent_user_stats (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE, -- ID Clerk de l'utilisateur
    total_reports INTEGER DEFAULT 0,
    total_confirmations INTEGER DEFAULT 0,
    recent_reports INTEGER DEFAULT 0,
    rank_position INTEGER DEFAULT 1,
    user_level INTEGER DEFAULT 1,
    badges JSONB DEFAULT '[]'::jsonb, -- Array de badges au format JSON
    points INTEGER DEFAULT 0,
    streak_days INTEGER DEFAULT 0,
    last_activity_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Contraintes
    CONSTRAINT fk_persistent_user_stats_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_persistent_user_stats_user_id ON persistent_user_stats(user_id);
CREATE INDEX IF NOT EXISTS idx_persistent_user_stats_points ON persistent_user_stats(points DESC);
CREATE INDEX IF NOT EXISTS idx_persistent_user_stats_level ON persistent_user_stats(user_level DESC);

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_persistent_user_stats_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour updated_at
DROP TRIGGER IF EXISTS trigger_update_persistent_user_stats_updated_at ON persistent_user_stats;
CREATE TRIGGER trigger_update_persistent_user_stats_updated_at
    BEFORE UPDATE ON persistent_user_stats
    FOR EACH ROW
    EXECUTE FUNCTION update_persistent_user_stats_updated_at();

-- Politique RLS (Row Level Security)
ALTER TABLE persistent_user_stats ENABLE ROW LEVEL SECURITY;

-- Politique : Les utilisateurs peuvent voir et modifier seulement leurs propres stats
CREATE POLICY "Users can view their own persistent stats" ON persistent_user_stats
    FOR SELECT USING (auth.uid()::text = user_id OR user_id IN (
        SELECT id FROM users WHERE id = auth.uid()::text
    ));

CREATE POLICY "Users can update their own persistent stats" ON persistent_user_stats
    FOR UPDATE USING (auth.uid()::text = user_id OR user_id IN (
        SELECT id FROM users WHERE id = auth.uid()::text
    ));

CREATE POLICY "Users can insert their own persistent stats" ON persistent_user_stats
    FOR INSERT WITH CHECK (auth.uid()::text = user_id OR user_id IN (
        SELECT id FROM users WHERE id = auth.uid()::text
    ));

-- Fonction pour calculer automatiquement les statistiques d'un utilisateur
CREATE OR REPLACE FUNCTION calculate_persistent_user_stats(target_user_id TEXT)
RETURNS JSONB AS $$
DECLARE
    stats JSONB;
    total_reports_count INTEGER;
    total_confirmations_count INTEGER;
    recent_reports_count INTEGER;
    user_points INTEGER;
    user_rank INTEGER;
    user_level INTEGER;
BEGIN
    -- Calculer le nombre total de signalements
    SELECT COUNT(*) INTO total_reports_count
    FROM reports
    WHERE user_id = target_user_id;
    
    -- Calculer le nombre total de confirmations
    SELECT COUNT(*) INTO total_confirmations_count
    FROM report_confirmations
    WHERE user_id = target_user_id;
    
    -- Calculer les signalements récents (7 derniers jours)
    SELECT COUNT(*) INTO recent_reports_count
    FROM reports
    WHERE user_id = target_user_id
    AND created_at >= NOW() - INTERVAL '7 days';
    
    -- Calculer les points (signalements * 10 + confirmations * 5)
    user_points := (total_reports_count * 10) + (total_confirmations_count * 5);
    
    -- Calculer le niveau basé sur les points
    user_level := GREATEST(1, (user_points / 100) + 1);
    
    -- Calculer le rang (position par rapport aux autres utilisateurs)
    SELECT COUNT(*) + 1 INTO user_rank
    FROM persistent_user_stats us
    WHERE us.points > user_points
    AND us.user_id != target_user_id;
    
    -- Construire l'objet JSON des statistiques
    stats := jsonb_build_object(
        'totalReports', total_reports_count,
        'totalConfirmations', total_confirmations_count,
        'recentReports', recent_reports_count,
        'points', user_points,
        'rank', user_rank,
        'level', user_level
    );
    
    RETURN stats;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour mettre à jour les statistiques d'un utilisateur
CREATE OR REPLACE FUNCTION update_persistent_user_stats(target_user_id TEXT)
RETURNS VOID AS $$
DECLARE
    calculated_stats JSONB;
BEGIN
    -- Calculer les nouvelles statistiques
    calculated_stats := calculate_persistent_user_stats(target_user_id);
    
    -- Insérer ou mettre à jour les statistiques
    INSERT INTO persistent_user_stats (
        user_id,
        total_reports,
        total_confirmations,
        recent_reports,
        points,
        rank_position,
        user_level,
        last_activity_date
    ) VALUES (
        target_user_id,
        (calculated_stats->>'totalReports')::INTEGER,
        (calculated_stats->>'totalConfirmations')::INTEGER,
        (calculated_stats->>'recentReports')::INTEGER,
        (calculated_stats->>'points')::INTEGER,
        (calculated_stats->>'rank')::INTEGER,
        (calculated_stats->>'level')::INTEGER,
        NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
        total_reports = EXCLUDED.total_reports,
        total_confirmations = EXCLUDED.total_confirmations,
        recent_reports = EXCLUDED.recent_reports,
        points = EXCLUDED.points,
        rank_position = EXCLUDED.rank_position,
        user_level = EXCLUDED.user_level,
        last_activity_date = NOW(),
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- Trigger pour mettre à jour automatiquement les stats quand un signalement est créé
CREATE OR REPLACE FUNCTION trigger_update_persistent_stats_on_report()
RETURNS TRIGGER AS $$
BEGIN
    -- Mettre à jour les stats de l'utilisateur qui a créé le signalement
    PERFORM update_persistent_user_stats(NEW.user_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour mettre à jour automatiquement les stats quand une confirmation est créée
CREATE OR REPLACE FUNCTION trigger_update_persistent_stats_on_confirmation()
RETURNS TRIGGER AS $$
BEGIN
    -- Mettre à jour les stats de l'utilisateur qui a confirmé
    PERFORM update_persistent_user_stats(NEW.user_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Appliquer les triggers
DROP TRIGGER IF EXISTS trigger_update_persistent_stats_on_report_insert ON reports;
CREATE TRIGGER trigger_update_persistent_stats_on_report_insert
    AFTER INSERT ON reports
    FOR EACH ROW
    EXECUTE FUNCTION trigger_update_persistent_stats_on_report();

DROP TRIGGER IF EXISTS trigger_update_persistent_stats_on_confirmation_insert ON report_confirmations;
CREATE TRIGGER trigger_update_persistent_stats_on_confirmation_insert
    AFTER INSERT ON report_confirmations
    FOR EACH ROW
    EXECUTE FUNCTION trigger_update_persistent_stats_on_confirmation();

-- Initialiser les statistiques pour tous les utilisateurs existants
-- (À exécuter une seule fois lors de la mise en place)
DO $$
DECLARE
    user_record RECORD;
BEGIN
    FOR user_record IN SELECT id FROM users LOOP
        PERFORM update_persistent_user_stats(user_record.id);
    END LOOP;
END $$;

COMMENT ON TABLE persistent_user_stats IS 'Table pour persister les statistiques utilisateur avec synchronisation automatique';
COMMENT ON FUNCTION calculate_persistent_user_stats(TEXT) IS 'Calcule les statistiques en temps réel pour un utilisateur';
COMMENT ON FUNCTION update_persistent_user_stats(TEXT) IS 'Met à jour les statistiques persistantes d un utilisateur';
