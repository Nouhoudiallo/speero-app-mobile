-- Script de diagnostic pour vérifier les rapports et leur synchronisation

-- 1. Vérifier combien de rapports locaux existent
SELECT 
    COUNT(*) as total_reports,
    COUNT(CASE WHEN cloud_id IS NOT NULL THEN 1 END) as synced_reports,
    COUNT(CASE WHEN cloud_id IS NULL THEN 1 END) as local_only_reports
FROM reports;

-- 2. Voir les détails des rapports locaux
SELECT 
    id,
    title,
    created_at,
    cloud_id,
    needs_sync,
    synced_at,
    CASE 
        WHEN cloud_id IS NULL THEN 'LOCAL_ONLY'
        WHEN synced_at IS NOT NULL THEN 'SYNCED'
        ELSE 'SYNC_PENDING'
    END as sync_status
FROM reports 
ORDER BY created_at DESC;

-- 3. Vérifier les confirmations existantes
SELECT 
    rc.id,
    rc.report_id,
    r.title as report_title,
    r.cloud_id,
    rc.sync_status,
    rc.retry_count,
    rc.created_at
FROM report_confirmations rc
LEFT JOIN reports r ON rc.report_id = r.id
ORDER BY rc.created_at DESC;

-- 4. Statistiques de synchronisation
SELECT 
    sync_status,
    COUNT(*) as count
FROM report_confirmations 
GROUP BY sync_status;
