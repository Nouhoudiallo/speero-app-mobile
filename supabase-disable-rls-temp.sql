-- Script temporaire pour désactiver RLS pendant les tests
-- ⚠️ ATTENTION: Utilisez ceci uniquement pendant le développement
-- ⚠️ Réactivez RLS en production pour la sécurité

-- Temporairement désactiver RLS sur les tables pour les tests
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_categories DISABLE ROW LEVEL SECURITY;

-- Message d'information
SELECT 'RLS temporairement désactivé pour les tests. RÉACTIVEZ-LE en production!' as warning;
