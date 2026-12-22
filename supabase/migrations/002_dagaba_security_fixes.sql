-- ============================================================================
-- DAGABA — ÉTAPE 1 : CORRECTION DE SÉCURITÉ CRITIQUE & ÉLEVÉE
-- Migration : 002_dagaba_security_fixes.sql
--
-- IMPORTANT :
-- 1. Exécutez d'abord 000_check_existing_state.sql (lecture seule) et faites
--    une sauvegarde Supabase avant d'exécuter ce script.
-- 2. Ce script est IDEMPOTENT et NE SUPPRIME aucune donnée (aucun DELETE,
--    aucun TRUNCATE, aucun DROP TABLE).
-- 3. Il ne recrée pas un verrou déjà présent sous le même nom ou équivalent.
-- 4. Déployez le code frontend mis à jour en même temps que cette migration
--    (car fetchAllProfiles() lit désormais la vue public_seller_profiles).
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. UTILITAIRE : Vérifier les droits priviligiés SQL Editor / service_role
-- ----------------------------------------------------------------------------
create or replace function public.is_privileged_db_context()
returns boolean
language sql
stable
set search_path = public
as $$
  select
    (auth.role() = 'service_role')
    or (
      auth.uid() is null
      and auth.role() is null
      and session_user in ('postgres', 'supabase_admin')
    );
$$;

revoke all on function public.is_privileged_db_context() from public;
grant execute on function public.is_privileged_db_context() to anon, authenticated;

-- Maintien explicite des droits sur is_admin() (requis par RLS meme pour anon)
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. PROFILES : Corriger protect_profile_privileged_fields()
--    Permet la promotion du premier admin depuis Supabase SQL Editor
--    tout en continuant à bloquer les clients API non-admin.
-- ----------------------------------------------------------------------------
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_privileged_db_context() or public.is_admin() then
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'L’identifiant du profil ne peut pas être modifié.';
  end if;
  if new.role is distinct from old.role then
    raise exception 'Seul un administrateur peut modifier le rôle d’un compte.';
  end if;
  if new.verified is distinct from old.verified then
    raise exception 'Seul un administrateur peut valider le badge vendeur vérifié.';
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'profiles'
      and t.tgname = 'trg_protect_profile_fields'
      and not t.tgisinternal
  ) then
    create trigger trg_protect_profile_fields
      before update on public.profiles
      for each row execute function public.protect_profile_privileged_fields();
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 3. PROFILES : Protéger les données personnelles (téléphones acheteurs, rôles)
--    - Vue publique public_seller_profiles : expose UNIQUEMENT la fiche
--      publique des vendeurs ayant une annonce active/vendue (SANS role,
--      SANS verification_pending, SANS numéros d'acheteurs).
--    - Politique SELECT sur public.profiles : limitée à soi-même, l'admin,
--      ou l'interlocuteur direct d'une conversation existante.
-- ----------------------------------------------------------------------------
create or replace view public.public_seller_profiles as
select
  p.id,
  p.name,
  p.farm_name,
  p.phone,
  p.city,
  p.neighborhood,
  p.verified,
  p.created_at
from public.profiles p
where exists (
  select 1
  from public.listings l
  where l.seller_id = p.id
    and l.status in ('active', 'vendu')
);

revoke all on table public.public_seller_profiles from public;
grant select on table public.public_seller_profiles to anon, authenticated;

drop policy if exists "profiles_select_public" on public.profiles;
drop policy if exists "profiles_select_authorized" on public.profiles;
create policy "profiles_select_authorized" on public.profiles
  for select using (
    auth.uid() = id
    or public.is_admin()
    or exists (
      select 1
      from public.conversations c
      where (c.buyer_id = auth.uid() and c.seller_id = profiles.id)
         or (c.seller_id = auth.uid() and c.buyer_id = profiles.id)
    )
  );

-- ----------------------------------------------------------------------------
-- 4. CONVERSATIONS : Verrouiller listing_id, buyer_id, seller_id, created_at
--    Empêche un participant de détourner l'identité d'une conversation via API.
--    Vérifie d'abord si la protection n'est pas déjà installée.
-- ----------------------------------------------------------------------------
create or replace function public.protect_conversation_immutable_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_privileged_db_context() or public.is_admin() then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.listing_id is distinct from old.listing_id
     or new.buyer_id is distinct from old.buyer_id
     or new.seller_id is distinct from old.seller_id
     or new.created_at is distinct from old.created_at then
    raise exception 'Les identifiants et participants d’une conversation ne peuvent pas être modifiés.';
  end if;

  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'conversations'
      and t.tgname = 'trg_protect_conversation_fields'
      and not t.tgisinternal
  ) then
    create trigger trg_protect_conversation_fields
      before update on public.conversations
      for each row execute function public.protect_conversation_immutable_fields();
  else
    raise notice 'Protection conversations déjà installée (trg_protect_conversation_fields).';
  end if;
end $$;

-- Bloquer la création de nouvelles conversations sur une annonce déjà vendue
drop policy if exists "conversations_insert_buyer" on public.conversations;
create policy "conversations_insert_buyer" on public.conversations
  for insert with check (
    auth.uid() = buyer_id
    and buyer_id <> seller_id
    and exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.seller_id = seller_id
        and l.status = 'active'
    )
  );

-- ----------------------------------------------------------------------------
-- 5. LISTINGS : Verrouiller seller_id, views, legacy_local_id, created_at
--    et empêcher un non-admin de réactiver une annonce retirée par modération.
--    Autorise l'incrément strict +1 via RPC increment_listing_views().
-- ----------------------------------------------------------------------------
create or replace function public.protect_listing_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  allow_view_bump boolean;
begin
  if public.is_privileged_db_context() or public.is_admin() then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.seller_id is distinct from old.seller_id
     or new.legacy_local_id is distinct from old.legacy_local_id
     or new.created_at is distinct from old.created_at then
    raise exception 'Les identifiants protégés de l’annonce ne peuvent pas être modifiés.';
  end if;

  if old.status = 'retire' and new.status is distinct from 'retire' then
    raise exception 'Seul un administrateur peut republier une annonce retirée.';
  end if;

  if new.views is distinct from old.views then
    allow_view_bump := coalesce(current_setting('dagaba.allow_view_increment', true), '') = '1';
    if not (allow_view_bump and new.views = old.views + 1 and old.status = 'active') then
      raise exception 'Le compteur de vues ne peut pas être modifié manuellement.';
    end if;
  end if;

  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'listings'
      and t.tgname = 'trg_protect_listing_fields'
      and not t.tgisinternal
  ) then
    create trigger trg_protect_listing_fields
      before update on public.listings
      for each row execute function public.protect_listing_privileged_fields();
  else
    raise notice 'Protection listings déjà installée (trg_protect_listing_fields).';
  end if;
end $$;

-- Mettre à jour increment_listing_views pour utiliser le flag transactionnel
-- et ne compter que les annonces actives.
create or replace function public.increment_listing_views(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform set_config('dagaba.allow_view_increment', '1', true);
  update public.listings
  set views = views + 1
  where id = p_listing_id and status = 'active';
end;
$$;

revoke all on function public.increment_listing_views(uuid) from public;
grant execute on function public.increment_listing_views(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. STORAGE : Réserver l'upload de listing-photos aux vendeurs & admins
--    (toujours confiné dans le dossier auth.uid()::text)
-- ----------------------------------------------------------------------------
drop policy if exists "listing_photos_owner_insert" on storage.objects;
create policy "listing_photos_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role in ('seller', 'admin')
    )
  );

-- ----------------------------------------------------------------------------
-- 7. REPORTS : Empêcher les doublons de signalements ouverts (sans rien effacer)
-- ----------------------------------------------------------------------------
do $$
declare
  dup_count integer;
begin
  select count(*) into dup_count
  from (
    select 1
    from public.reports
    where resolved = false and reporter_id is not null
    group by listing_id, reporter_id
    having count(*) > 1
  ) d;

  if dup_count > 0 then
    raise notice 'ATTENTION : % doublon(s) de signalement ouvert détecté(s). Index unique ignoré sans supprimer de données.', dup_count;
  else
    create unique index if not exists idx_reports_unique_open_per_user
      on public.reports (listing_id, reporter_id)
      where resolved = false and reporter_id is not null;
  end if;
end $$;

commit;

-- Force PostgREST à recharger immédiatement le cache du schéma (vue public_seller_profiles)
notify pgrst, 'reload schema';
