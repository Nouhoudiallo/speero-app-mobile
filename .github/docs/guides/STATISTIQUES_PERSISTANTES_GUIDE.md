# Guide d'installation - Statistiques utilisateur persistantes

Ce guide explique comment mettre en place le système de statistiques utilisateur persistantes avec Supabase.

## 🎯 Objectif

Permettre la persistance des statistiques utilisateur (signalements, confirmations, points, badges, etc.) dans la base de données Supabase pour assurer la continuité lors du changement d'appareil.

## 📋 Étapes d'installation

### 1. Exécuter le script SQL dans Supabase

1. **Ouvrir Supabase Dashboard**
   - Aller sur [supabase.com](https://supabase.com)
   - Ouvrir votre projet Speero

2. **Exécuter le script SQL**
   - Aller dans `SQL Editor` 
   - Copier le contenu du fichier `user-stats-table.sql`
   - Exécuter le script (cela créera la table et les fonctions)

### 2. Vérifier la création de la table

```sql
-- Vérifier que la table existe
SELECT * FROM user_stats LIMIT 5;

-- Vérifier les fonctions
SELECT routine_name FROM information_schema.routines 
WHERE routine_name IN ('calculate_user_stats', 'update_user_stats');
```

### 3. Test de fonctionnement

```sql
-- Tester le calcul de statistiques pour un utilisateur
SELECT calculate_user_stats('USER_ID_CLERK');

-- Tester la mise à jour des statistiques
SELECT update_user_stats('USER_ID_CLERK');
```

## 🚀 Utilisation dans l'application

### Hook principal : `useCloudUserStats`

```typescript
import { useCloudUserStats } from '../hooks/useCloudUserStats';

function ProfileScreen() {
  const { stats, loading, refreshStats, addBadge } = useCloudUserStats();

  return (
    <View>
      {stats && (
        <Text>Points: {stats.points}</Text>
        <Text>Niveau: {stats.level}</Text>
        <Text>Rang: {stats.rank}</Text>
        <Text>Streak: {stats.streakDays} jours</Text>
      )}
    </View>
  );
}
```

### Service direct : `CloudUserStatsService`

```typescript
import { CloudUserStatsService } from '../services/cloudUserStatsService';

// Récupérer les statistiques
const stats = await CloudUserStatsService.getUserStats(userId);

// Forcer la mise à jour
await CloudUserStatsService.updateUserStats(userId);

// Ajouter un badge
await CloudUserStatsService.addBadge(userId, 'first_report');
```

## 🔄 Synchronisation automatique

Le système se synchronise automatiquement lors de :

1. **Connexion de l'utilisateur** : Les stats sont récupérées depuis la DB
2. **Création d'un signalement** : Trigger PostgreSQL met à jour les stats
3. **Confirmation d'un signalement** : Trigger PostgreSQL met à jour les stats
4. **Ouverture de l'app** : Refresh périodique des statistiques

## 📊 Structure des données

### Table `user_stats`
```sql
{
  id: UUID,
  user_id: TEXT, -- ID Clerk de l'utilisateur
  total_reports: INTEGER,
  total_confirmations: INTEGER,
  recent_reports: INTEGER,
  rank_position: INTEGER,
  user_level: INTEGER,
  badges: JSONB,
  points: INTEGER,
  streak_days: INTEGER,
  last_activity_date: TIMESTAMP,
  created_at: TIMESTAMP,
  updated_at: TIMESTAMP
}
```

### Interface TypeScript
```typescript
interface UserStatsDisplay {
  totalReports: number;
  totalConfirmations: number;
  recentReports: number;
  rank: number;
  level: number;
  badges: string[];
  points: number;
  streakDays: number;
}
```

## 🏆 Système de points et badges

### Calcul des points
- **Signalement créé** : +10 points
- **Confirmation donnée** : +5 points
- **Niveau** : points ÷ 100 + 1

### Badges automatiques
Vous pouvez ajouter des badges via :
```typescript
await CloudUserStatsService.addBadge(userId, 'first_report');
await CloudUserStatsService.addBadge(userId, 'helpful_citizen');
```

## 🔧 Maintenance

### Recalculer toutes les statistiques
```sql
-- Recalculer pour tous les utilisateurs
DO $$
DECLARE
    user_record RECORD;
BEGIN
    FOR user_record IN SELECT id FROM users LOOP
        PERFORM update_user_stats(user_record.id);
    END LOOP;
END $$;
```

### Vérifier l'intégrité des données
```sql
-- Comparer les stats calculées vs stockées
SELECT 
  us.user_id,
  us.total_reports as stored_reports,
  (calculate_user_stats(us.user_id)->>'totalReports')::int as calculated_reports
FROM user_stats us
WHERE us.total_reports != (calculate_user_stats(us.user_id)->>'totalReports')::int;
```

## ⚠️ Notes importantes

1. **Première installation** : Le script initialise automatiquement les stats pour tous les utilisateurs existants

2. **Performance** : Les triggers se déclenchent automatiquement, pas besoin d'intervention manuelle

3. **Sécurité** : Les politiques RLS garantissent que chaque utilisateur ne voit que ses propres statistiques

4. **Backup** : Les statistiques sont sauvegardées avec le reste de la base Supabase

## 🎉 Avantages

✅ **Persistance cross-device** : Les stats survivent au changement d'appareil  
✅ **Synchronisation automatique** : Pas d'intervention manuelle nécessaire  
✅ **Performance optimisée** : Calculs PostgreSQL natifs  
✅ **Sécurité** : Politiques RLS intégrées  
✅ **Extensibilité** : Facile d'ajouter de nouveaux types de stats  

## 🚨 Dépannage

### Problème : Stats non mises à jour
```sql
-- Vérifier les triggers
SELECT * FROM pg_trigger WHERE tgname LIKE '%stats%';

-- Forcer la mise à jour manuelle
SELECT update_user_stats('USER_ID');
```

### Problème : Permissions refusées
```sql
-- Vérifier les politiques RLS
SELECT * FROM pg_policies WHERE tablename = 'user_stats';
```
