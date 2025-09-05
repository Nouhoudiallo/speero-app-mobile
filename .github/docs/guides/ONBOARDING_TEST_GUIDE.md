# 🧪 TEST DU SYSTÈME D'ONBOARDING

## Étapes de test

### 1. **Préparation de la base de données**
```sql
-- Dans Supabase SQL Editor
-- Exécuter le contenu de ADD_ONBOARDING_FIELD.sql

-- Vérifier que le champ a été ajouté
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name = 'has_completed_onboarding';
```

### 2. **Test avec un nouvel utilisateur**
1. Vider le cache de l'application (ou la désinstaller/réinstaller)
2. Se connecter avec un compte Google qui n'existe pas encore en base
3. ✅ **Résultat attendu** : L'onboarding s'affiche automatiquement

### 3. **Test de navigation dans l'onboarding**
1. Naviguer avec les boutons "Précédent" et "Suivant"
2. Tester les indicateurs de progression (dots)
3. Tester le bouton "Passer"
4. ✅ **Résultat attendu** : Navigation fluide avec animations

### 4. **Test de finalisation**
1. Aller jusqu'au dernier slide
2. Cliquer sur "Commencer"
3. ✅ **Résultat attendu** : 
   - Redirection vers l'application principale
   - Notification de bienvenue
   - En base : `has_completed_onboarding = true`

### 5. **Test de persistance**
1. Fermer et rouvrir l'application
2. Se reconnecter avec le même compte
3. ✅ **Résultat attendu** : Accès direct sans onboarding

### 6. **Test avec utilisateur existant**
```sql
-- Marquer un utilisateur existant pour voir l'onboarding
UPDATE users 
SET has_completed_onboarding = FALSE 
WHERE id = 'USER_ID_ICI';
```
1. Se connecter avec ce compte
2. ✅ **Résultat attendu** : L'onboarding s'affiche

## 🔍 Points de vérification

### Interface utilisateur
- [ ] Les 5 slides s'affichent correctement
- [ ] Les animations sont fluides
- [ ] Les icônes sont visibles
- [ ] Les couleurs changent selon le slide
- [ ] Les dots de progression sont mis à jour
- [ ] Les boutons réagissent aux interactions

### Fonctionnalités
- [ ] Navigation entre les slides
- [ ] Possibilité de passer l'onboarding
- [ ] Finalisation de l'onboarding
- [ ] Redirection vers l'application
- [ ] Notification de bienvenue

### Base de données
- [ ] Champ `has_completed_onboarding` créé
- [ ] Valeur mise à jour après onboarding
- [ ] Pas de problème RLS (Row Level Security)

### Performance
- [ ] Chargement rapide de l'onboarding
- [ ] Pas de lag dans les animations
- [ ] Synchronisation efficace avec la base

## 🐛 Cas de test d'erreur

### Hors ligne
1. Mettre l'appareil hors ligne
2. Compléter l'onboarding
3. ✅ **Résultat attendu** : 
   - Onboarding local complété
   - Synchronisation différée
   - Notification d'attente de sync

### Erreur base de données
1. Simuler une erreur de connexion Supabase
2. Compléter l'onboarding
3. ✅ **Résultat attendu** : 
   - Onboarding local complété
   - Message d'erreur approprié
   - Retry automatique plus tard

### Cache corrompu
1. Corrompre le cache local
2. Démarrer l'application
3. ✅ **Résultat attendu** : 
   - Rechargement depuis la base
   - Fonctionnement normal

## 📊 Métriques à surveiller

### Logs à vérifier
```
🔐 Utilisateur non connecté pour vérifier l'onboarding
🎯 Statut onboarding pour [USER_ID]: [STATUS]
✅ Marquage de l'onboarding comme terminé pour [USER_ID]
🎉 Onboarding marqué comme terminé
```

### Base de données
```sql
-- Vérifier les statistiques d'onboarding
SELECT 
  COUNT(*) as total_users,
  COUNT(CASE WHEN has_completed_onboarding = true THEN 1 END) as completed,
  COUNT(CASE WHEN has_completed_onboarding = false OR has_completed_onboarding IS NULL THEN 1 END) as pending
FROM users;
```

## 🎯 Critères de succès

1. ✅ **Installation** : Script SQL exécuté sans erreur
2. ✅ **Affichage** : Onboarding visible pour nouveaux utilisateurs
3. ✅ **Navigation** : Toutes les interactions fonctionnent
4. ✅ **Persistance** : Statut sauvegardé en base
5. ✅ **Performance** : Pas de lag, animations fluides
6. ✅ **Robustesse** : Gestion d'erreur appropriée

---

## 🚀 Commandes de test rapide

```bash
# Nettoyer le cache Metro et Expo
npx expo r -c

# Redémarrer avec cache vidé
npx expo start --clear
```

```sql
-- Reset onboarding pour tous (test)
UPDATE users SET has_completed_onboarding = FALSE;

-- Vérifier le statut
SELECT id, email, has_completed_onboarding FROM users LIMIT 10;
```

Le système d'onboarding est prêt pour les tests ! 🎉
