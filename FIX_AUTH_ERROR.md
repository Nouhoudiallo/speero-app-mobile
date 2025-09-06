# Correction de l'erreur "Authentification incomplète"

## Problème identifié

L'erreur "Authentification incomplète" qui apparaît brièvement après l'authentification Google dans l'APK (mais pas dans Expo Go) était causée par une configuration incorrecte du **scheme** et du **redirectUrl** pour l'authentification OAuth.

## Changements apportés

### 1. Configuration du scheme dans `sign-in.tsx`

**Avant :**
```tsx
redirectUrl: AuthSession.makeRedirectUri(),
```

**Après :**
```tsx
redirectUrl: AuthSession.makeRedirectUri({ 
  scheme: 'speero-driver',
  path: '/oauth-native-callback'
}),
```

### 2. Ajout des intent filters Android dans `app.json`

Ajout de la configuration pour gérer les deep links OAuth :

```json
"intentFilters": [
  {
    "action": "VIEW",
    "autoVerify": true,
    "data": [
      {
        "scheme": "speero-driver"
      }
    ],
    "category": [
      "BROWSABLE",
      "DEFAULT"
    ]
  }
]
```

### 3. Gestion améliorée des deep links dans `_layout.tsx`

Ajout d'un listener pour les deep links OAuth entrants.

### 4. Page de callback OAuth

Création de `oauth-native-callback.tsx` pour gérer le retour de l'authentification.

### 5. Délai de redirection augmenté

Dans `AuthLayout`, le délai de redirection a été augmenté de 200ms à 500ms pour les APK.

## Configuration requise dans Clerk Dashboard

Assurez-vous que dans votre dashboard Clerk, dans les paramètres OAuth pour Google, vous avez configuré :

**Redirect URIs :**
- `speero-driver://oauth-native-callback` (pour l'APK)
- `exp://[votre-expo-url]/oauth-native-callback` (pour Expo Go, si nécessaire)

## Test

1. Rebuilder l'APK avec : `./build-apk.sh`
2. Installer le nouvel APK
3. Tester l'authentification Google
4. L'erreur "Authentification incomplète" ne devrait plus apparaître

## Pourquoi ça marche maintenant

- **Expo Go** : Utilise un scheme dynamique fourni par Expo, donc `AuthSession.makeRedirectUri()` sans paramètres fonctionne
- **APK** : Nécessite un scheme statique défini dans `app.json`, d'où la nécessité de spécifier explicitement le scheme dans `makeRedirectUri()`

Cette différence explique pourquoi l'erreur n'apparaissait qu'avec l'APK et pas avec Expo Go.
