-- 🚀 SCRIPT SIMPLE POUR CORRIGER L'ERREUR report_confirmations
-- Copiez et collez ce script entier dans l'éditeur SQL de Supabase puis cliquez sur "Run"

-- Créer la table des confirmations de signalements
CREATE TABLE IF NOT EXISTS public.report_confirmations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  confirmed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_id TEXT,
  platform TEXT CHECK (platform IN ('ios', 'android')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(report_id, user_id)
);

-- Index pour optimiser les performances
CREATE INDEX IF NOT EXISTS idx_report_confirmations_report_id ON public.report_confirmations(report_id);
CREATE INDEX IF NOT EXISTS idx_report_confirmations_user_id ON public.report_confirmations(user_id);
CREATE INDEX IF NOT EXISTS idx_report_confirmations_created_at ON public.report_confirmations(created_at DESC);

-- Activer la sécurité au niveau des lignes
ALTER TABLE public.report_confirmations ENABLE ROW LEVEL SECURITY;

-- Politiques de sécurité
CREATE POLICY "Anyone can view confirmations" ON public.report_confirmations
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own confirmations" ON public.report_confirmations
  FOR INSERT WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can delete own confirmations" ON public.report_confirmations
  FOR DELETE USING (auth.uid()::text = user_id);

-- Documentation
COMMENT ON TABLE public.report_confirmations IS 'Table des confirmations de signalements par les utilisateurs';

-- Message de succès
SELECT 'Table report_confirmations créée avec succès! ✅' AS message;
