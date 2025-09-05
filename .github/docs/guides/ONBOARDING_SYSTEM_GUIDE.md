# 🎯 SYSTÈME D'ONBOARDING - GUIDE D'INSTALLATION

## Vue d'ensemble
Ce système d'onboarding affiche une série de slides animés lors de la première connexion d'un utilisateur, puis mémorise dans la base de données que l'utilisateur a complété l'onboarding.

## ✅ Fichiers créés/modifiés

### 1. **Script SQL** - `ADD_ONBOARDING_FIELD.sql`
Ajoute le champ `has_completed_onboarding` à la table `users`.

### 2. **Composant d'onboarding** - `src/components/OnboardingScreen.tsx`
- 5 slides animés expliquant l'application
- Animations fluides avec Reanimated
- Navigation par boutons et indicateurs de progression
- Possibilité de passer l'onboarding

### 3. **Hook de gestion** - `src/hooks/useOnboarding.ts`
- Vérifie automatiquement le statut d'onboarding
- Gère la finalisation de l'onboarding
- Synchronise avec la base de données

### 4. **Service utilisateur étendu** - `src/services/cloudUserService.ts`
- Méthode `completeOnboarding(userId)` pour marquer l'onboarding comme terminé
- Méthode `hasCompletedOnboarding(userId)` pour vérifier le statut
- Interface `CloudUser` étendue avec le champ `has_completed_onboarding`

### 5. **Store étendu** - `src/store/appStore.ts`
- Actions `checkOnboardingStatus()` et `completeOnboarding()`
- État `shouldShowOnboarding` persisté en cache
- Synchronisation automatique avec la base de données

### 6. **Layout modifié** - `app/(tabs)/_layout.tsx`
- Intégration de l'onboarding après connexion
- Affichage conditionnel basé sur le statut d'onboarding
- Loader pendant la vérification du statut

## 🚀 Instructions d'installation

### Étape 1: Exécuter le script SQL
```sql
-- Dans l'éditeur SQL de Supabase, exécuter :
-- Le contenu du fichier ADD_ONBOARDING_FIELD.sql
```

### Étape 2: Installer les dépendances (si nécessaire)
Les icônes utilisées sont déjà dans le projet :
- `@expo/vector-icons/AntDesign`
- `@expo/vector-icons/Ionicons` 
- `@expo/vector-icons/MaterialIcons`

### Étape 3: Tester le système
1. Supprimer le cache de l'app (ou désinstaller/réinstaller)
2. Se connecter avec un nouveau compte Google
3. L'onboarding devrait s'afficher automatiquement
4. Terminer l'onboarding → ne devrait plus s'afficher

## 🎨 Fonctionnalités

### Slides d'onboarding :
1. **Bienvenue** - Introduction à Speero
2. **Signaler** - Comment signaler des incidents
3. **Carte** - Visualiser les signalements
4. **Confirmer** - Confirmer les signalements des autres
5. **Points** - Système de gamification

### Animations :
- Transitions fluides entre slides
- Effets de scale et fade
- Indicateurs de progression animés
- Boutons avec feedback tactile

### Persistance :
- Statut stocké en base de données
- Cache local pour performance
- Synchronisation automatique

## 🔧 Configuration

### Pour marquer tous les utilisateurs existants comme ayant fait l'onboarding :
```sql
UPDATE users 
SET has_completed_onboarding = TRUE 
WHERE has_completed_onboarding IS NULL OR has_completed_onboarding = FALSE;
```

### Pour forcer l'affichage de l'onboarding à un utilisateur :
```sql
UPDATE users 
SET has_completed_onboarding = FALSE 
WHERE id = 'USER_ID_HERE';
```

### Pour désactiver l'onboarding globalement :
Commenter le bloc d'onboarding dans `app/(tabs)/_layout.tsx` :
```tsx
// if (shouldShowOnboarding) {
//   return <OnboardingScreen onComplete={completeOnboarding} />;
// }
```

## 📱 Expérience utilisateur

1. **Première connexion** : L'utilisateur voit l'onboarding
2. **Navigation** : Peut naviguer entre les slides ou passer
3. **Finalisation** : Clique sur "Commencer" au dernier slide
4. **Accès app** : Redirigé vers l'application principale
5. **Connexions suivantes** : Accès direct sans onboarding

## 🐛 Résolution de problèmes

### L'onboarding ne s'affiche pas :
- Vérifier que le champ `has_completed_onboarding` existe en base
- Vérifier que l'utilisateur est bien synchronisé
- Consulter les logs pour les erreurs de connexion

### L'onboarding se répète :
- Vérifier que `completeOnboarding()` est bien appelé
- Vérifier les permissions de la table `users`
- Vider le cache de l'application

### Erreurs de synchronisation :
- Vérifier la connexion réseau
- Vérifier les tokens d'authentification Clerk
- Consulter les logs Supabase

## 🎯 Points d'amélioration futurs

1. **Analytics** : Tracking du parcours d'onboarding
2. **A/B Testing** : Différentes versions d'onboarding
3. **Personnalisation** : Onboarding adapté au profil utilisateur
4. **Tutoriels in-app** : Guides contextuels dans l'application
5. **Gamification** : Récompenses pour compléter l'onboarding

---

Le système d'onboarding est maintenant prêt à être utilisé ! 🎉
