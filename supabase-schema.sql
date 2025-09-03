-- Script SQL pour créer les tables Supabase
-- Exécutez ces commandes dans l'éditeur SQL de Supabase

-- Table des utilisateurs
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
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
  last_sync_at TIMESTAMPTZ,
  device_id TEXT,
  platform TEXT CHECK (platform IN ('ios', 'android'))
);

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_device ON public.users(device_id);
CREATE INDEX IF NOT EXISTS idx_users_platform ON public.users(platform);

-- Table des signalements
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  location_address TEXT,
  images TEXT, -- JSON stocké comme texte
  severity TEXT CHECK (severity IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
  status TEXT CHECK (status IN ('pending', 'in_progress', 'resolved', 'rejected')) DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_id TEXT,
  platform TEXT CHECK (platform IN ('ios', 'android'))
);

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_reports_user_id ON public.reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON public.reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_location ON public.reports(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_reports_platform ON public.reports(platform);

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

-- Insérer des catégories par défaut
INSERT INTO public.report_categories (name, description, icon, color) VALUES
  ('Embouteillage', 'Bouchon de circulation', '🚗', '#EF4444'),
  ('Accident', 'Accident de la route', '⚠️', '#F59E0B'),
  ('Travaux', 'Travaux routiers', '🚧', '#F97316'),
  ('Route fermée', 'Fermeture de route', '🚫', '#DC2626'),
  ('Manifestation', 'Rassemblement ou manifestation', '👥', '#8B5CF6'),
  ('Véhicule en panne', 'Véhicule arrêté', '🔧', '#6B7280')
ON CONFLICT (name) DO NOTHING;

-- Table des actions utilisateur (pour le système de points)
CREATE TABLE IF NOT EXISTS public.user_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  points_earned INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour les actions
CREATE INDEX IF NOT EXISTS idx_user_actions_user_id ON public.user_actions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_actions_created_at ON public.user_actions(created_at DESC);

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers pour updated_at
CREATE TRIGGER update_users_updated_at 
  BEFORE UPDATE ON public.users 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reports_updated_at 
  BEFORE UPDATE ON public.reports 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_categories_updated_at 
  BEFORE UPDATE ON public.report_categories 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Politiques RLS (Row Level Security) pour la sécurité
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_actions ENABLE ROW LEVEL SECURITY;

-- Politique pour les utilisateurs : peuvent voir et modifier leurs propres données
CREATE POLICY "Users can view own data" ON public.users
  FOR SELECT USING (auth.uid()::text = id);

CREATE POLICY "Users can update own data" ON public.users
  FOR UPDATE USING (auth.uid()::text = id);

CREATE POLICY "Users can insert own data" ON public.users
  FOR INSERT WITH CHECK (auth.uid()::text = id);

-- Politique pour les signalements : peuvent voir tous, mais modifier seulement les leurs
CREATE POLICY "Anyone can view reports" ON public.reports
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own reports" ON public.reports
  FOR INSERT WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own reports" ON public.reports
  FOR UPDATE USING (auth.uid()::text = user_id);

CREATE POLICY "Users can delete own reports" ON public.reports
  FOR DELETE USING (auth.uid()::text = user_id);

-- Politique pour les actions utilisateur
CREATE POLICY "Users can view own actions" ON public.user_actions
  FOR SELECT USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert own actions" ON public.user_actions
  FOR INSERT WITH CHECK (auth.uid()::text = user_id);

-- Les catégories sont publiques en lecture seule
CREATE POLICY "Anyone can view categories" ON public.report_categories
  FOR SELECT USING (true);

-- Vue pour les statistiques utilisateur (optionnel)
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

-- Commentaires pour la documentation
COMMENT ON TABLE public.users IS 'Table des utilisateurs de l''application Speero';
COMMENT ON TABLE public.reports IS 'Table des signalements de trafic';
COMMENT ON TABLE public.report_categories IS 'Catégories de signalements disponibles';
COMMENT ON TABLE public.user_actions IS 'Historique des actions utilisateur pour le système de points';

-- Afficher un message de confirmation
SELECT 'Tables Supabase créées avec succès pour Speero!' AS status;
