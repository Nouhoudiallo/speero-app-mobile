applyTo: '**'
[Règles de développement pour Speero - App de signalement de trafic Conakry]

## Structure et organisation
1. Respecter la structure du projet : placer les pages dans `app/`, les composants réutilisables dans `src/components/`, les assets dans `assets/`.
2. Utiliser NativeWind pour le style et respecter la cohérence visuelle (couleurs : bleu principal, rouge pour alertes).
3. Authentification : intégrer Clerk pour toutes les pages nécessitant une identification.
4. Utiliser TypeScript pour tous les fichiers de logique et de composants.

## Code et qualité
5. Documenter chaque nouvelle fonctionnalité dans `.github/suivi-fonctionnalites.md`.
6. Respecter les conventions de nommage (camelCase pour les variables/fonctions, PascalCase pour les composants).
7. Valider le code avec ESLint et Prettier avant chaque commit.
8. Tester les fonctionnalités principales avant mise en production.
9. Utiliser des commits clairs et descriptifs (format : "feat:", "fix:", "docs:").

## Spécifications Speero
10. Interface adaptée aux chauffeurs : boutons grands, texte lisible, actions rapides.
11. Géolocalisation : demander permissions utilisateur avant d'accéder à la position.
12. Signalements : inclure localisation, heure, sévérité et description optionnelle.
13. Données temps réel : simuler pour le développement, préparer intégration API.
14. Localisation Conakry : utiliser coordonnées et noms de lieux locaux (Fidel Castro, Le Prince, etc.).

## Documentation
15. Mettre à jour le README.md en cas de modification majeure.
16. Commenter les fonctions complexes et les APIs externes.[Règles de développement pour Speero]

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
