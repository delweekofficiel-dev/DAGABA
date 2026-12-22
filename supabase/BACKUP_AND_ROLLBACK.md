# Sauvegarde, vérification et retour arrière — Étape 1 (Sécurité Dagaba)

Aucune donnée utilisateur n’est supprimée ou modifiée par cette étape.

## 1. Sauvegarde avant migration (obligatoire)

1. **Sauvegarde gérée Supabase** : ouvrez **Supabase Dashboard → Database → Backups** et vérifiez qu’un point de sauvegarde récent existe (ou créez-en un si votre offre le permet).
2. **Sauvegarde locale recommandée (offre gratuite)** : exportez un dump schéma + données depuis votre ordinateur avec `pg_dump` (chaîne de connexion depuis **Database → Connection string**, jamais stockée dans le projet) :
   ```bash
   pg_dump "$SUPABASE_DB_URL" --no-owner --no-privileges -f dagaba_backup_avant_002.sql
   ```
   *(Gardez ce fichier hors de Git.)*

## 2. Vérifier l’état existant (lecture seule)

Dans **Supabase Dashboard → SQL Editor → New query**, exécutez `supabase/migrations/000_check_existing_state.sql` et vérifiez :
- Si `trg_protect_conversation_fields` ou `trg_protect_listing_fields` existent déjà (ils ne seront pas recréés en double).
- Si la requête #7 détecte des signalements ouverts en doublon (aucune ligne ne sera supprimée : l’index unique sera simplement ignoré avec une `NOTICE`).

## 3. Appliquer la migration de sécurité

1. Exécutez `supabase/migrations/002_dagaba_security_fixes.sql` dans le **SQL Editor**.
2. Vérifiez que la transaction se termine par `Success. No rows returned` (et consultez l’onglet *Messages* pour les éventuelles `NOTICE`).
3. Déployez la version mise à jour de l’application (qui lit les vendeurs publics depuis `public.public_seller_profiles`).

## 4. Tests rapides de sécurité après migration

- **Visiteur non connecté (`anon`)** :
  - `listings` et `public_seller_profiles` s’affichent normalement.
  - `select * from public.profiles;` ne renvoie aucune ligne d’autres utilisateurs (aucun numéro d’acheteur ni rôle `admin` exposé).
- **Participant à une conversation** :
  - Tenter `update conversations set seller_id = '...' where id = '...';` échoue avec *« Les identifiants et participants d’une conversation ne peuvent pas être modifiés »*.
- **Vendeur** :
  - Tenter `update listings set views = 9999 where id = '...';` échoue.
  - Tenter de republier une annonce passée en `retire` par l’admin échoue.
- **SQL Editor (admin projet)** :
  - La requête manuelle de promotion du premier administrateur fonctionne désormais.

## 5. Procédure de retour arrière (Rollback)

Si un problème apparaît après l’exécution de `002_dagaba_security_fixes.sql` :
1. Exécutez `supabase/migrations/002_dagaba_security_fixes_rollback.sql` dans le **SQL Editor**.
2. Aucune donnée (`profiles`, `listings`, `favorites`, `conversations`, `messages`, `reports`, Storage) n’est supprimée.
3. Redéployez l’ancienne version frontend si nécessaire.
