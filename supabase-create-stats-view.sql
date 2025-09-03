-- Créer la vue user_stats pour les statistiques
-- Exécutez ce script après avoir créé les tables principales

CREATE OR REPLACE VIEW public.user_stats AS
SELECT 
  u.id,
  u.email,
  u.first_name,
  u.last_name,
  u.points,
  u.level,
  u.experience,
  u.platform,
  u.created_at,
  COUNT(r.id) AS total_reports,
  COUNT(CASE WHEN r.status = 'resolved' THEN 1 END) AS resolved_reports,
  COUNT(CASE WHEN r.status = 'pending' THEN 1 END) AS pending_reports,
  COUNT(CASE WHEN r.status = 'in_progress' THEN 1 END) AS in_progress_reports,
  COUNT(CASE WHEN r.status = 'rejected' THEN 1 END) AS rejected_reports,
  MAX(r.created_at) AS last_report_at,
  MIN(r.created_at) AS first_report_at
FROM public.users u
LEFT JOIN public.reports r ON u.id = r.user_id
GROUP BY u.id, u.email, u.first_name, u.last_name, u.points, u.level, u.experience, u.platform, u.created_at;

-- Vérification
SELECT 'Vue user_stats créée avec succès!' as status;
SELECT COUNT(*) as users_in_stats FROM public.user_stats;
