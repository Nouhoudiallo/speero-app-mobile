-- Script de correction des politiques RLS
-- Exécutez ce script dans votre éditeur SQL Supabase

-- Supprimer les anciennes politiques qui posent problème
DROP POLICY IF EXISTS "Users can view own data" ON public.users;
DROP POLICY IF EXISTS "Users can update own data" ON public.users;
DROP POLICY IF EXISTS "Users can insert own data" ON public.users;

-- Recréer les politiques avec une approche plus permissive
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid()::text = id);

CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid()::text = id);

CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid()::text = id);

-- Politique temporaire pour permettre l'insertion sans vérification stricte de l'utilisateur
-- (utile pendant les tests de développement)
CREATE POLICY "Allow authenticated users to insert" ON public.users
  FOR INSERT TO authenticated WITH CHECK (true);

-- Vérifier que les politiques sont bien créées
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename IN ('users', 'reports', 'report_categories')
ORDER BY tablename, policyname;
