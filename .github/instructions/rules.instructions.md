applyTo: '*'
[Règles de développement pour Speero]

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
