# Speero App Mobile

Application mobile Speero développée avec React Native et Expo.

## Structure du projet

```
├── app/                 # Pages et navigation (Expo Router)
├── src/
│   ├── components/      # Composants React réutilisables
│   ├── config/          # Configuration de l'application
│   ├── hooks/           # Hooks React personnalisés
│   ├── lib/             # Bibliothèques et utilitaires
│   ├── services/        # Services API et logique métier
│   ├── store/           # Gestion d'état (Zustand)
│   └── utils/           # Fonctions utilitaires
├── assets/              # Images, fonts et ressources statiques
└── .github/docs/        # Documentation du projet
```

## Installation

```bash
npm install
```

## Scripts disponibles

```bash
npm start          # Démarrer le serveur de développement
npm run android    # Lancer sur Android
npm run ios        # Lancer sur iOS
npm run web        # Lancer sur le web
npm run lint       # Linter le code
npm run db:generate # Générer les migrations DB
npm run db:migrate  # Appliquer les migrations DB
npm run db:studio   # Ouvrir Drizzle Studio
```

## Technologies utilisées

- **React Native** avec **Expo**
- **TypeScript**
- **Expo Router** pour la navigation
- **TailwindCSS** avec **NativeWind**
- **Zustand** pour la gestion d'état
- **Supabase** pour la base de données
- **Clerk** pour l'authentification

## Documentation

Toute la documentation technique, les guides et les corrections sont organisés dans le dossier [`.github/docs/`](./.github/docs/README.md).

## Développement

1. Cloner le projet
2. Installer les dépendances : `npm install`
3. Configurer les variables d'environnement dans `.env`
4. Démarrer le projet : `npm start`
