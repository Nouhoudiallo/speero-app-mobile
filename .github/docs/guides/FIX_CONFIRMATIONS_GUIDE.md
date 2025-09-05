# 🚀 Instructions pour corriger l'erreur report_confirmations

## ⚠️ Problème identifié
L'application affiche ce message d'avertissement :
```
⚠️  Table report_confirmations n'existe pas dans Supabase. Veuillez exécuter le script de création de la table.
```

## 🔧 Solution rapide (2 minutes)

### Étape 1 : Accéder à Supabase
1. Connectez-vous à votre [dashboard Supabase](https://supabase.com/dashboard)
2. Sélectionnez votre projet Speero
3. Cliquez sur **"SQL Editor"** dans le menu de gauche

### Étape 2 : Exécuter le script de création
1. Copiez tout le contenu du fichier `supabase-update-confirmations.sql`
2. Collez-le dans l'éditeur SQL de Supabase  
3. Cliquez sur **"Run"** ou appuyez sur `Ctrl+Enter`

### Étape 3 : Vérifier la création
Vous devriez voir ce message de succès :
```
✅ Table report_confirmations créée avec succès!
```

### Étape 4 : Redémarrer l'application
```bash
npm start -- --clear
```

## 📋 Alternative : Script complet (si l'étape 2 ne fonctionne pas)

Si vous préférez, copiez et exécutez ce script SQL directement :

```sql
-- Créer la table des confirmations de signalements
CREATE TABLE IF NOT EXISTS public.report_confirmations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  confirmed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_id TEXT,
  platform TEXT CHECK (platform IN ('ios', 'android')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(report_id, user_id)
);

-- Index pour optimiser les performances
CREATE INDEX IF NOT EXISTS idx_report_confirmations_report_id ON public.report_confirmations(report_id);
CREATE INDEX IF NOT EXISTS idx_report_confirmations_user_id ON public.report_confirmations(user_id);
CREATE INDEX IF NOT EXISTS idx_report_confirmations_created_at ON public.report_confirmations(created_at DESC);

-- Activer la sécurité au niveau des lignes (RLS)
ALTER TABLE public.report_confirmations ENABLE ROW LEVEL SECURITY;

-- Politiques de sécurité
CREATE POLICY "Anyone can view confirmations" ON public.report_confirmations
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own confirmations" ON public.report_confirmations
  FOR INSERT WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can delete own confirmations" ON public.report_confirmations
  FOR DELETE USING (auth.uid()::text = user_id);

-- Documentation
COMMENT ON TABLE public.report_confirmations IS 'Table des confirmations de signalements par les utilisateurs';
```

## ✅ Résultat attendu

Après avoir exécuté le script, l'avertissement disparaîtra et vous verrez :
```
✅ Auto-sync completed successfully
✅ Confirmation synchronisée vers le cloud
```

## 🎯 Fonctionnalités activées

Une fois la table créée, les utilisateurs pourront :
- ✅ Confirmer les signalements d'autres utilisateurs  
- ✅ Voir le nombre de confirmations pour chaque signalement
- ✅ Synchroniser automatiquement entre appareils
- ✅ Participer au système de validation communautaire

## 🆘 Besoin d'aide ?

Si vous rencontrez des problèmes :
1. Vérifiez que vous êtes connecté au bon projet Supabase
2. Assurez-vous d'avoir les permissions d'administration
3. Vérifiez que les autres tables (users, reports) existent déjà
4. Contactez l'équipe de développement si le problème persiste

## 📱 Test de fonctionnement

Pour tester que tout fonctionne :
1. Ouvrez l'application
2. Consultez la liste des signalements
3. Essayez de confirmer un signalement d'un autre utilisateur
4. Vérifiez qu'aucune erreur n'apparaît dans les logs

---
*Cette correction est nécessaire une seule fois par projet Supabase.*
