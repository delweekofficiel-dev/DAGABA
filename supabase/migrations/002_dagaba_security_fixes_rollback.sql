-- ============================================================================
-- DAGABA — RETOUR ARRIÈRE (ROLLBACK) DE 002_dagaba_security_fixes.sql
--
-- Utilisez ce script UNIQUEMENT si vous devez revenir à l'état exact de
-- 001_dagaba_schema.sql. Ne supprime aucune donnée utilisateur.
-- ============================================================================

begin;

-- 1. Retirer l'index anti-doublon des signalements ouverts
drop index if exists public.idx_reports_unique_open_per_user;

-- 2. Restaurer la politique Storage d'insertion précédente
drop policy if exists "listing_photos_owner_insert" on storage.objects;
create policy "listing_photos_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 3. Retirer le trigger de verrouillage sur listings et restaurer increment_listing_views
drop trigger if exists trg_protect_listing_fields on public.listings;
drop function if exists public.protect_listing_privileged_fields();

create or replace function public.increment_listing_views(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.listings
  set views = views + 1
  where id = p_listing_id and status in ('active', 'vendu');
end;
$$;

revoke all on function public.increment_listing_views(uuid) from public;
grant execute on function public.increment_listing_views(uuid) to anon, authenticated;

-- 4. Retirer le trigger de verrouillage sur conversations et restaurer la policy insert
drop trigger if exists trg_protect_conversation_fields on public.conversations;
drop function if exists public.protect_conversation_immutable_fields();

drop policy if exists "conversations_insert_buyer" on public.conversations;
create policy "conversations_insert_buyer" on public.conversations
  for insert with check (
    auth.uid() = buyer_id
    and buyer_id <> seller_id
    and exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.seller_id = seller_id
        and l.status in ('active', 'vendu')
    )
  );

-- 5. Restaurer la lecture publique précédente sur profiles et supprimer la vue
drop policy if exists "profiles_select_authorized" on public.profiles;
create policy "profiles_select_public" on public.profiles
  for select using (true);

drop view if exists public.public_seller_profiles;

-- 6. Restaurer protect_profile_privileged_fields() d'origine
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' or public.is_admin() then
    return new;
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

drop function if exists public.is_privileged_db_context();

commit;
