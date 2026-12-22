# Guide simple — Sauvegarde, vérification, migration et retour arrière (Dagaba)

Projet Supabase : **`https://cvoyuwifabqwvnsjhxvh.supabase.co`**

Aucune donnée réelle, aucun compte, aucune annonce et aucune conversation ne sont supprimés par ces scripts. Le trigger **`trg_protect_conversation_identity`** déjà présent est **conservé sans doublon**.

---

## Étape 1 — Sauvegarder la base (avant toute modification)

1. Ouvrez **Supabase Dashboard → Database → Backups**.
2. Vérifiez qu’une sauvegarde récente existe.
3. *(Recommandé sur offre gratuite)* Depuis votre ordinateur, faites une copie locale :
   ```bash
   pg_dump "VOTRE_CONNECTION_STRING_SUPABASE" --no-owner --no-privileges -f dagaba_backup_avant_002.sql
   ```
   *(Gardez ce fichier sur votre ordinateur, ne l’envoyez jamais dans GitHub ni dans le chat.)*

## Étape 2 — Vérifier l’état actuel (lecture seule)

1. Ouvrez **Supabase Dashboard → SQL Editor → New query**.
2. Copiez-collez tout le contenu de `supabase/migrations/000_check_existing_state.sql`.
3. Cliquez sur **Run**.
4. Vérifiez dans les résultats :
   - Les 6 tables (`profiles`, `listings`, `favorites`, `conversations`, `messages`, `reports`) ont bien `rls_enabled = true`.
   - `trg_protect_conversation_identity` apparaît bien sur `conversations`.
   - Notez s’il existe des doublons de signalements ouverts (requête #8).

## Étape 3 — Appliquer la migration 002 (après votre accord)

1. Dans **SQL Editor → New query**, copiez-collez `supabase/migrations/002_dagaba_security_fixes.sql`.
2. Cliquez sur **Run**.
3. Lisez l’onglet **Messages** : vous devez voir `CONSERVÉ : trg_protect_conversation_identity existe déjà — aucun doublon créé.` (et éventuellement un avertissement si des signalements en doublon existaient — rien n’est supprimé).
4. La dernière ligne (`notify pgrst, 'reload schema';`) force Supabase à reconnaître immédiatement `public.public_seller_profiles` et corrige définitivement l’erreur **`PGRST205`**.

## Étape 4 — Tests de vérification rapides après migration

- **Catalogue public** : ouvrez Dagaba sans être connecté → les annonces s’affichent sans erreur `PGRST205`, la catégorie **Autres animaux** est présente.
- **Protection acheteurs** : dans SQL Editor en testant le rôle `anon`, `select * from public.profiles;` ne retourne aucune ligne d’acheteur.
- **Conversation** : un acheteur envoie un message sur une annonce active → le vendeur reçoit le message, répond, et l’indicateur non lu s’affiche et disparaît à l’ouverture.
- **Annonce vendue** : impossible de créer une nouvelle conversation ni de cliquer sur Appeler/WhatsApp/Message sur une annonce `vendu`.

## Étape 5 — Retour arrière sécurisé (si nécessaire)

Si un problème survient, exécutez `supabase/migrations/002_dagaba_security_fixes_rollback.sql` dans **SQL Editor**.
Ce script :
- ne supprime **aucune** donnée utilisateur ;
- ne supprime **pas** `trg_protect_conversation_identity` ;
- ne rend **pas** les numéros des acheteurs publics ;
- conserve la catégorie `autre` si au moins une annonce l’utilise déjà.
