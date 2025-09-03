-- Schema Supabase simplifié pour Speero App
-- Authentification gérée par Clerk, Supabase utilisé uniquement comme base de données

-- Extension pour générer des UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table des utilisateurs (synchronisée depuis l'app avec Clerk)
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY, -- ID Clerk
  email TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  image_url TEXT,
  phone_number TEXT,
  username TEXT,
  points INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  experience INTEGER NOT NULL DEFAULT 0,
  bio TEXT,
  date_of_birth TEXT,
  gender TEXT,
  city TEXT,
  country TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_id TEXT,
  platform TEXT CHECK (platform IN ('ios', 'android'))
);

-- Table des signalements
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL REFERENCES public.users(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  latitude REAL,
  longitude REAL,
  location_address TEXT,
  images TEXT, -- JSON string des URLs d'images
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'resolved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_id TEXT,
  platform TEXT CHECK (platform IN ('ios', 'android'))
);

-- Table des catégories de signalement
CREATE TABLE IF NOT EXISTS public.report_categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT,
  color TEXT NOT NULL DEFAULT '#3B82F6',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_reports_user_id ON public.reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON public.reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_location ON public.reports(latitude, longitude);

-- Insérer des catégories par défaut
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

-- Triggers pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reports_updated_at BEFORE UPDATE ON public.reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- IMPORTANT: Désactiver RLS car l'authentification est gérée par Clerk
-- En production, vous pouvez implémenter des politiques RLS basées sur les JWT Clerk
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_categories DISABLE ROW LEVEL SECURITY;

-- Vue pour les statistiques utilisateur
CREATE OR REPLACE VIEW public.user_stats AS
SELECT 
  u.id,
  u.points,
  u.level,
  u.experience,
  COUNT(r.id) AS total_reports,
  COUNT(CASE WHEN r.status = 'resolved' THEN 1 END) AS resolved_reports,
  COUNT(CASE WHEN r.status = 'pending' THEN 1 END) AS pending_reports,
  MAX(r.created_at) AS last_report_at
FROM public.users u
LEFT JOIN public.reports r ON u.id = r.user_id
GROUP BY u.id, u.points, u.level, u.experience;

SELECT 'Schema créé avec succès! RLS désactivé - authentification gérée par Clerk.' as status;
