# 🛠️ Guide d'Utilisation - Outils de Diagnostic

## 📊 Diagnostic de Synchronisation

### **Accès :**
1. Aller dans l'onglet **Paramètres** 
2. Faire défiler jusqu'à la section "Outils"
3. Appuyer sur **"Diagnostic de synchronisation"**

### **Fonctionnalités :**

#### 🔍 **Lancer le Diagnostic**
- Affiche les statistiques des rapports :
  - Total des rapports locaux
  - Nombre synchronisés avec le cloud
  - Nombre en local seulement
- Liste les rapports problématiques (non synchronisés)
- Montre les confirmations en échec

#### 🔄 **Forcer Sync Rapports**
- Force la synchronisation de tous les rapports locaux vers Supabase
- Utile si certains rapports n'ont pas été synchronisés automatiquement
- Met à jour les `cloud_id` manquants

#### 🧹 **Nettoyer Confirmations Échouées**
- Supprime les confirmations qui ont échoué après 3 tentatives
- Libère l'espace de stockage local
- Évite les tentatives infinies

## 🎯 Utilisation pour Résoudre l'Erreur UUID

### **Étape 1 : Diagnostic**
```
1. Ouvrir le diagnostic de synchronisation
2. Appuyer sur "Lancer le Diagnostic"
3. Noter les rapports "Locaux seulement"
```

### **Étape 2 : Synchronisation**
```
1. Si des rapports sont non synchronisés
2. Appuyer sur "🔄 Forcer Sync Rapports"
3. Attendre la fin de la synchronisation
```

### **Étape 3 : Vérification**
```
1. Relancer le diagnostic
2. Vérifier que plus de rapports ont des cloud_id
3. Tester une confirmation de rapport
```

### **Étape 4 : Nettoyage (Optionnel)**
```
1. Si des confirmations sont en échec
2. Appuyer sur "🧹 Nettoyer Confirmations Échouées"
3. Cela supprime les tentatives échouées
```

## 📋 Interprétation des Résultats

### ✅ **État Normal :**
- Total rapports : X
- Synchronisés : X (100% ou proche)
- Locaux seulement : 0
- Aucune confirmation problématique

### ⚠️ **Problèmes Détectés :**
- **Locaux seulement > 0** : Rapports sans cloud_id (cause de l'erreur UUID)
- **Confirmations "failed"** : Tentatives échouées de confirmation
- **"Cloud ID: Manquant"** : Rapport sans UUID pour Supabase

### 🚨 **Actions Requises :**
- Forcer la synchronisation si des rapports sont locaux uniquement
- Nettoyer les confirmations échouées si elles s'accumulent
- Redémarrer l'app après les corrections majeures

## 💡 **Conseils de Dépannage**

1. **Si "Forcer Sync" échoue :**
   - Vérifier la connexion internet
   - Vérifier les credentials Supabase
   - Redémarrer l'application

2. **Si l'erreur UUID persiste :**
   - S'assurer que les nouveaux rapports sont bien synchronisés
   - Éviter de confirmer les anciens rapports non synchronisés
   - Utiliser le nettoyage pour supprimer les problèmes persistants

3. **Logs à surveiller :**
   - `"Rapport non synchronisé, confirmation locale seulement"`
   - `"Confirmation synchronisée vers le cloud"`
   - Plus d'erreur `"invalid input syntax for type uuid"`

---
**Note :** Ces outils sont intégrés dans les paramètres et permettent un diagnostic et une correction en temps réel des problèmes de synchronisation.
