-- 🔍 SCRIPT DE VÉRIFICATION - Exécutez ceci APRÈS avoir créé la table
-- Pour vérifier que la table report_confirmations a été créée correctement

-- Vérifier l'existence de la table
SELECT 
  'Table report_confirmations' AS verification,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_name = 'report_confirmations' 
      AND table_schema = 'public'
    ) 
    THEN '✅ EXISTE' 
    ELSE '❌ MANQUANTE' 
  END AS status;

-- Vérifier les colonnes de la table
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'report_confirmations' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Vérifier les index
SELECT
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'report_confirmations'
  AND schemaname = 'public';

-- Vérifier les politiques RLS
SELECT
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'report_confirmations'
  AND schemaname = 'public';

-- Test d'insertion (optionnel - décommentez si vous voulez tester)
-- INSERT INTO public.report_confirmations (report_id, user_id) 
-- VALUES ('00000000-0000-0000-0000-000000000001'::uuid, 'test_user_id');

SELECT 'Vérification terminée! Si vous voyez des résultats ci-dessus, la table est bien créée.' AS final_message;
