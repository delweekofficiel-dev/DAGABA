-- ============================================================================
-- DAGABA — RETOUR ARRIÈRE SÉCURISÉ (ROLLBACK) DE 002_dagaba_security_fixes.sql
--
-- PRINCIPES DE SÉCURITÉ STRICTEMENT RESPECTÉS :
-- - NE SUPPRIME JAMAIS aucune donnée (aucun DELETE, TRUNCATE, DROP TABLE).
-- - NE SUPPRIME JAMAIS trg_protect_conversation_identity.
-- - NE RESTAURE JAMAIS profiles_select_public (using true) — les téléphones
--   et données privées des acheteurs restent protégés.
-- - NE RESTAURE JAMAIS les anciennes politiques RLS permissives.
-- - Retire uniquement les nouveaux objets applicatifs optionnels ajoutés par 002.
-- ============================================================================

begin;

-- 1. Retirer uniquement les fonctions RPC ajoutées par 002 (le frontend a un fallback)
drop function if exists public.mark_conversation_read(uuid);
drop function if exists public.send_message_and_notify(uuid, text);
drop function if exists public.create_conversation_with_message(uuid, text);

-- 2. Retirer les nouveaux index de performance / anti-doublon si besoin
drop index if exists public.idx_reports_unique_open_per_user;
drop index if exists public.idx_reports_reporter;
drop index if exists public.idx_reports_listing;
drop index if exists public.idx_conversations_listing;
drop index if exists public.idx_favorites_listing;
drop index if exists public.idx_listings_region;

-- 3. Catégorie 'autre' : ne revenir à l'ancienne contrainte QUE si aucune annonce ne l'utilise
do $$
declare
  autre_count integer;
begin
  select count(*) into autre_count from public.listings where category = 'autre';
  if autre_count > 0 then
    raise notice 'CONSERVÉ : % annonce(s) utilisent la catégorie "autre". Contrainte non modifiée pour préserver vos données.', autre_count;
  else
    alter table public.listings drop constraint if exists listings_category_check;
    alter table public.listings
      add constraint listings_category_check
      check (category in ('chevre', 'mouton', 'boeuf', 'poulet', 'lapin'));
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- ÉLÉMENTS VOLONTAIREMENT CONSERVÉS POUR VOTRE SÉCURITÉ :
-- - public.trg_protect_conversation_identity (intact)
-- - public.trg_protect_profile_fields (intact)
-- - public.trg_protect_listing_fields (intact)
-- - public.profiles RLS "profiles_select_authorized" (acheteurs protégés)
-- - public.public_seller_profiles (vue publique sécurisée vendeurs)
-- - public.conversations RLS "conversations_insert_buyer" (status = 'active')
-- - storage.objects RLS "listing_photos_owner_insert" (seller/admin ou avatar perso)
-- - colonnes avatar_url, suspended, region (conservées pour ne perdre aucune donnée)
-- ----------------------------------------------------------------------------

commit;

notify pgrst, 'reload schema';
