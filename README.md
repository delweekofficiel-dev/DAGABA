# Dagaba — Plateforme de vente d'animaux au Mali (Supabase)

**Dagaba** est une application web installable (PWA), mobile-first, en français (`FR`) et bambara (`BM`), dédiée à l'achat et la vente d'animaux au Mali (chèvres, moutons, bœufs, poulets et lapins).

## Configuration Supabase requise

1. **Variables d'environnement** (dans les Secrets du projet ou `.env.local` en local) :
   ```env
   VITE_SUPABASE_URL=https://VOTRE-PROJET.supabase.co
   VITE_SUPABASE_ANON_KEY=VOTRE_CLE_ANON_PUBLIQUE
   ```
   > **Sécurité** : ne placez **jamais** la clé `service_role` dans le frontend ni dans une variable `VITE_`.

2. **Exécuter le schéma SQL, Storage, Realtime et RLS** :
   Ouvrez **Supabase Dashboard → SQL Editor → New query**, copiez le contenu de `supabase/migrations/001_dagaba_schema.sql` et exécutez-le.

   Ce script crée :
   - `public.profiles` (rôles `buyer`, `seller`, `admin` + protection contre l'auto-promotion)
   - `public.listings` (annonces, lots, `legacy_local_id` pour migration idempotente)
   - `public.favorites`
   - `public.conversations` et `public.messages` (avec Realtime activé)
   - `public.reports` (signalements et modération)
   - Bucket Storage `listing-photos` (5 Mo max, JPEG/PNG/WebP, dossier par utilisateur)
   - Politiques **RLS** sur toutes les tables et sur Storage
   - Fonction RPC `increment_listing_views(uuid)`

3. **Promouvoir le premier administrateur** (après votre inscription dans l'application) :
   ```sql
   update public.profiles
   set role = 'admin', verified = true
   where id = (select id from auth.users where email = 'VOTRE_EMAIL@EXEMPLE.COM');
   ```

4. **Migration des anciennes données `localStorage`** :
   Une fois connecté avec un compte **Vendeur** ou **Administrateur**, ouvrez le **Tableau de bord** : un panneau propose de migrer les annonces et favoris locaux vers Supabase sans supprimer `localStorage`. Le nettoyage local n'intervient qu'après confirmation manuelle.

## Authentification (sans confirmation e-mail obligatoire)

L'inscription et la connexion utilisent **Supabase Auth** (email + mot de passe, choix du rôle **Vendeur** ou **Acheteur**). Aucun écran d'attente ni confirmation d'e-mail n'est exigé dans l'application. La récupération du mot de passe (« Mot de passe oublié ? ») reste active.

### Action à effectuer dans Supabase Dashboard
1. Ouvrez **Supabase Dashboard → Authentication → Providers → Email**.
2. Désactivez **Confirm email** puis cliquez sur **Save**.
3. Dans **Authentication → URL Configuration**, conservez `http://localhost:3000` (pour vos tests locaux) ou l'URL publique de Dagaba afin que les liens de réinitialisation de mot de passe fonctionnent.

### Lancer en local
1. Créez un fichier `.env.local` à la racine du projet :
   ```env
   VITE_SUPABASE_URL=https://VOTRE-PROJET.supabase.co
   VITE_SUPABASE_ANON_KEY=VOTRE_CLE_ANON_PUBLIQUE
   ```
   *(Ne mettez jamais la clé `service_role`.)*
2. Installez et lancez :
   ```bash
   npm install
   npm run dev
   ```
3. Ouvrez **`http://localhost:3000`**, créez un compte dans **Compte → Inscription** avec simplement votre e-mail et votre mot de passe : vous accédez immédiatement à votre compte.

## Build de production

```bash
npm run build
```
