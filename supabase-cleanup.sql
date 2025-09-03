-- Script de nettoyage complet pour Supabase
-- Exécutez ce script EN PREMIER pour nettoyer complètement la base

-- Supprimer les triggers existants
DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
DROP TRIGGER IF EXISTS update_reports_updated_at ON public.reports;
DROP TRIGGER IF EXISTS update_report_categories_updated_at ON public.report_categories;

-- Supprimer la fonction trigger
DROP FUNCTION IF EXISTS update_updated_at_column();

-- Supprimer les vues si elles existent
DROP VIEW IF EXISTS public.user_stats;

-- Supprimer les tables dans l'ordre (à cause des foreign keys)
DROP TABLE IF EXISTS public.user_actions CASCADE;
DROP TABLE IF EXISTS public.reports CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
DROP TABLE IF EXISTS public.report_categories CASCADE;

-- Message de confirmation
SELECT 'Base de données nettoyée avec succès!' as status;
