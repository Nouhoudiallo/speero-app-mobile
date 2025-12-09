```instructions
applyTo: '*'
[Règles de développement pour Speero - App de signalement de trafic Conakry]

## Structure et organisation 100% Cloud-Native
1. **Structure du projet modernisée** : 
   - Pages dans `app/` (Expo Router)
   - Composants réutilisables dans `src/components/`
   - Hooks personnalisés dans `src/hooks/`
   - Services cloud dans `src/services/`
   - Store Zustand global dans `src/store/`
   - Utilitaires dans `src/utils/`
   - Assets dans `assets/`

2. **Architecture 100% Cloud avec Supabase** :
   - Utiliser `CloudReportService` et `CloudUserService` pour toutes les opérations CRUD
   - Hooks cloud-native : `useCloudReports`, `useCloudUserStats`, `useCloudUsers`
   - Store Zustand global avec `useAppStore` pour la gestion d'état
   - Cache intelligent avec `useSmartCache` pour éviter les chargements répétitifs

3. **Style et design** :
   - NativeWind pour le styling avec Tailwind CSS
   - Cohérence visuelle : bleu principal (#3B82F6), rouge pour alertes
   - Design adapté aux chauffeurs : boutons grands, texte lisible, actions rapides

4. **Authentification et utilisateurs** :
   - Clerk pour l'authentification OAuth (Google, Apple)
   - `CloudUserService` pour la gestion des profils utilisateur
   - Hooks `useCloudUsers` pour les opérations utilisateur
   - Onboarding automatique avec `useOnboarding`

## Code et qualité
5. **TypeScript strict** pour tous les fichiers de logique et composants
6. **Documentation** : Mettre à jour `.github/suivi-fonctionnalites.md` pour chaque nouvelle fonctionnalité
7. **Conventions de nommage** :
   - camelCase pour variables/fonctions
   - PascalCase pour composants React
   - Services préfixés par "Cloud" (CloudReportService, CloudUserService)
   - Hooks préfixés par "use" (useCloudReports, useAppStore)

8. **Validation et tests** :
   - ESLint et Prettier avant chaque commit
   - Tester fonctionnalités principales avant production
   - Commits descriptifs : "feat:", "fix:", "docs:", "refactor:"

## Architecture Speero Cloud-Native
9. **Services cloud prioritaires** :
   - `CloudReportService` : création, lecture, confirmation signalements
   - `CloudUserService` : gestion profils, statistiques, onboarding
   - `CloudUserStatsService` : statistiques persistantes cross-device
   - `SupabaseService` : client Supabase unifié

10. **Hooks modernes** :
    - `useCloudReports` : signalements temps réel
    - `useCloudUserStats` : statistiques utilisateur persistantes
    - `useAppStore` : store global Zustand avec cache
    - `useSmartCache` : chargement intelligent sans écrans répétitifs
    - `useNetworkSync` : synchronisation automatique online/offline

11. **Store et état global** :
    - Store Zustand centralisé dans `src/store/appStore.ts`
    - Types TypeScript dans `src/store/types.ts`
    - Service de notifications dans `src/store/notificationService.ts`
    - Service de sync dans `src/store/syncService.ts`

## Spécifications Speero
12. **Interface utilisateur optimisée** :
    - Adaptée aux chauffeurs : navigation simple, actions rapides
    - Géolocalisation : permissions avant accès position
    - Carte interactive avec Leaflet + vue satellite Esri
    - Formulaires cloud-native avec `CloudCreateReportForm`

13. **Système de signalements** :
    - Création directe dans Supabase via `CloudReportService`
    - Catégories : Embouteillage, Accident, Travaux, Police, etc.
    - Géolocalisation précise avec adresse reverse geocoding
    - Système de confirmations temps réel
    - Statuts : pending, confirmed, resolved, false_alarm

14. **Données et performance** :
    - Architecture 100% cloud, pas de SQLite/Drizzle
    - Cache intelligent pour navigation fluide
    - Synchronisation temps réel avec Supabase
    - Optimisations réseau avec détection connectivity

15. **Localisation Conakry** :
    - Coordonnées par défaut : [9.5085, -13.7122]
    - Noms de lieux locaux : Fidel Castro, Le Prince, Kaloum, etc.
    - Carte satellite haute résolution Esri World Imagery
    - Reverse geocoding pour adresses automatiques

## Technologies principales
16. **Stack technique moderne** :
    - React Native + Expo Router pour navigation
    - TypeScript strict pour type safety
    - Supabase PostgreSQL pour backend cloud
    - Clerk pour authentification OAuth
    - Zustand pour state management global
    - NativeWind pour styling Tailwind CSS
    - Leaflet pour cartographie interactive

17. **Composants et utilitaires** :
    - Composants UI réutilisables dans `src/components/UI/`
    - CrossPlatformPicker pour sélections iOS/Android
    - InlineMapSelector pour géolocalisation sur carte
    - PermissionManager pour gestion permissions natives
    - CategoryUtils pour mapping catégories signalements

## Documentation et maintenance
18. **Mise à jour documentation** : README.md pour modifications majeures
19. **Commentaires** : Fonctions complexes et intégrations API externes
20. **Suivi des fonctionnalités** : `.github/suivi-fonctionnalites.md` détaillé

## Liens de documentation utiles
- [Expo Router (navigation)](https://docs.expo.dev/routing/introduction/)
- [Clerk (authentification)](https://clerk.com/docs/expo)
- [Supabase (backend cloud)](https://supabase.com/docs)
- [Zustand (state management)](https://docs.pmnd.rs/zustand/getting-started/introduction)
- [NativeWind (styling)](https://www.nativewind.dev/v4/overview)
- [Leaflet (cartographie)](https://leafletjs.com/reference.html)

**Version actuelle :** v6.0.0 - Architecture 100% Cloud-Native
**Dernière mise à jour :** 12 septembre 2025
**Statut :** Production ready avec architecture cloud moderne
```[Règles de développement pour Speero]

1. Respecter la structure du projet : placer les pages dans `app/`, les composants réutilisables dans `components/`, les assets dans `assets/`.
2. Utiliser NativeWind pour le style et respecter la cohérence visuelle.
3. Authentification : intégrer Clerk pour toutes les pages nécessitant une identification.
4. Utiliser TypeScript pour tous les fichiers de logique et de composants.
5. Documenter chaque nouvelle fonctionnalité dans `.github/suivi-fonctionnalites.md`.
6. Respecter les conventions de nommage (camelCase pour les variables/fonctions, PascalCase pour les composants).
7. Valider le code avec ESLint et Prettier avant chaque commit.
8. Tester les fonctionnalités principales avant mise en production.
9. Utiliser des commits clairs et descriptifs.
10. Mettre à jour le README.md en cas de modification majeure.


## Liens de documentation utiles

- [Clerk (authentification)](https://clerk.com/docs/expo)
- [Shadcn UI (composants)](https://ui.shadcn.com/docs)
- [Expo (framework)](https://docs.expo.dev/get-started/introduction/)
