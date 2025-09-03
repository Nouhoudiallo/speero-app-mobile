-- Insertion des catégories par défaut
-- Exécutez ce script APRÈS avoir créé les tables avec supabase-schema-clean.sql

INSERT INTO public.report_categories (name, description, icon, color) VALUES
  ('Embouteillage', 'Bouchon de circulation', '🚗', '#EF4444'),
  ('Accident', 'Accident de la route', '⚠️', '#F59E0B'),
  ('Travaux', 'Travaux routiers', '🚧', '#F97316'),
  ('Route fermée', 'Fermeture de route', '🚫', '#DC2626'),
  ('Manifestation', 'Rassemblement ou manifestation', '👥', '#8B5CF6'),
  ('Véhicule en panne', 'Véhicule arrêté', '🔧', '#6B7280'),
  ('Nids de poule', 'Route dégradée', '🕳️', '#92400E'),
  ('Feux défaillants', 'Feux de circulation en panne', '🚦', '#DC2626'),
  ('Contrôle de police', 'Contrôle routier', '👮', '#1E40AF'),
  ('Intempéries', 'Conditions météo difficiles', '🌧️', '#0F766E')
ON CONFLICT (name) DO NOTHING;

-- Vérifier que tout est bien créé
SELECT 
  'Tables créées:' as status,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('users', 'reports', 'report_categories')) as table_count,
  (SELECT count(*) FROM public.report_categories) as categories_count;
