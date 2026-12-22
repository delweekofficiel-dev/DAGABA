-- ============================================================================
-- DAGABA — MIGRATION 002 : SÉCURITÉ, VUE VENDEURS, CATÉGORIE « AUTRE »,
--                          MESSAGERIE TRANSACTIONNELLE & INDEX
-- Projet : https://cvoyuwifabqwvnsjhxvh.supabase.co
--
-- GARANTIES :
-- - NE SUPPRIME aucun compte, aucune annonce, aucune conversation, aucun message.
-- - CONSERVE le trigger existant trg_protect_conversation_identity (aucun doublon).
-- - NE REND JAMAIS les informations privées des acheteurs publiques.
-- - Idempotent : peut être relancé sans erreur.
--
-- ⚠️ NE PAS EXÉCUTER avant d'avoir fait une sauvegarde et exécuté
--    000_check_existing_state.sql.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. UTILITAIRES SÉCURITÉ (search_path figé)
-- ----------------------------------------------------------------------------
create or replace function public.is_privileged_db_context()
returns boolean
language sql
stable
set search_path = public
as $$
  select
    coalesce(auth.role(), '') = 'service_role'
    or (
      auth.uid() is null
      and auth.role() is null
      and session_user in ('postgres', 'supabase_admin')
    );
$$;

revoke all on function public.is_privileged_db_context() from public;
grant execute on function public.is_privileged_db_context() to anon, authenticated;

-- Vérification / durcissement de is_admin() (execute requis par RLS pour anon & authenticated)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. PROFILES : Colonnes optionnelles (avatar_url, suspended), protection & RLS
--    (conserve la protection role / verified / suspended / id pour tous les clients API)
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists avatar_url text
  check (avatar_url is null or avatar_url = '' or avatar_url ~* '^https?://');

alter table public.profiles
  add column if not exists suspended boolean not null default false;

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
  if new.suspended is distinct from old.suspended then
    raise exception 'Seul un administrateur peut suspendre ou réactiver un compte.';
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
  else
    raise notice 'OK : trg_protect_profile_fields déjà présent sur profiles.';
  end if;
end $$;

-- Politique SELECT stricte sur public.profiles :
-- uniquement soi-même, un admin, ou l'interlocuteur direct d'une conversation existante.
-- Les téléphones des acheteurs, les rôles et verification_pending ne sont JAMAIS publics.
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
-- 3. VUE PUBLIQUE public.public_seller_profiles (résout PGRST205)
--    - Exclut totalement les acheteurs (role = 'buyer').
--    - Exclut role, verification_pending et toute donnée privée.
--    - N'expose le téléphone professionnel du vendeur QUE lorsqu'il a au
--      moins une annonce ACTIVE en cours (sinon chaîne vide '').
--    Note technique : dans PostgreSQL, une vue sans security_invoker s'exécute
--    avec les droits du propriétaire uniquement pour cette projection limitée ;
--    la table public.profiles reste protégée par RLS.
-- ----------------------------------------------------------------------------
create or replace view public.public_seller_profiles as
select
  p.id,
  p.name,
  p.farm_name,
  p.avatar_url,
  case
    when exists (
      select 1
      from public.listings l_active
      where l_active.seller_id = p.id
        and l_active.status = 'active'
    ) then p.phone
    else ''
  end as phone,
  p.city,
  p.neighborhood,
  p.verified,
  p.created_at
from public.profiles p
where p.role in ('seller', 'admin')
  and coalesce(p.suspended, false) = false
  and exists (
    select 1
    from public.listings l
    where l.seller_id = p.id
      and l.status in ('active', 'vendu')
  );

revoke all on table public.public_seller_profiles from public;
grant select on table public.public_seller_profiles to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. CONVERSATIONS : CONSERVER trg_protect_conversation_identity (PAS DE DOUBLON)
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'conversations'
      and t.tgname = 'trg_protect_conversation_identity'
      and not t.tgisinternal
  ) then
    raise notice 'CONSERVÉ : trg_protect_conversation_identity existe déjà — aucun doublon créé.';
  else
    -- Création de secours uniquement sur une base vierge où le trigger n'existe pas encore
    execute $fn$
      create or replace function public.protect_conversation_identity()
      returns trigger
      language plpgsql
      security definer
      set search_path = public
      as $body$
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
      $body$;
    $fn$;

    create trigger trg_protect_conversation_identity
      before update on public.conversations
      for each row execute function public.protect_conversation_identity();

    raise notice 'CRÉÉ : trg_protect_conversation_identity (était absent sur cette base).';
  end if;
end $$;

-- Bloquer la création de nouvelles conversations sur une annonce vendue ou retirée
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
-- 5. LISTINGS : Catégorie « autre » (Autres animaux) + verrou champs sensibles
--    Sans modifier ni supprimer aucune annonce existante.
-- ----------------------------------------------------------------------------
-- Colonne region (optionnelle) et statuts ('en_attente', 'active', 'vendu', 'retire')
alter table public.listings
  add column if not exists region text
  check (region is null or char_length(region) <= 80);

do $$
declare
  old_con record;
begin
  for old_con in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'listings'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%category%'
  loop
    execute format('alter table public.listings drop constraint %I', old_con.conname);
  end loop;

  alter table public.listings
    add constraint listings_category_check
    check (category in ('chevre', 'mouton', 'boeuf', 'poulet', 'lapin', 'autre'));

  for old_con in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'listings'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%status%'
  loop
    execute format('alter table public.listings drop constraint %I', old_con.conname);
  end loop;

  alter table public.listings
    add constraint listings_status_check
    check (status in ('en_attente', 'active', 'vendu', 'retire'));
end $$;

-- Public : uniquement active et vendu. Propriétaire / Admin : voient aussi en_attente et retire.
drop policy if exists "listings_select_public" on public.listings;
create policy "listings_select_public" on public.listings
  for select using (
    status in ('active', 'vendu')
    or seller_id = auth.uid()
    or public.is_admin()
  );

-- Bloquer la publication par un compte suspendu tout en conservant les droits vendeur/admin
drop policy if exists "listings_insert_seller_or_admin" on public.listings;
create policy "listings_insert_seller_or_admin" on public.listings
  for insert with check (
    auth.uid() = seller_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role in ('seller', 'admin')
        and coalesce(p.suspended, false) = false
    )
  );

-- Verrouiller seller_id, views, legacy_local_id, created_at et republication après 'retire'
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
    raise notice 'OK : trg_protect_listing_fields déjà présent sur listings.';
  end if;
end $$;

-- Incrément de vues sécurisé (+1 strict, annonces actives uniquement)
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
-- 6. MESSAGERIE TRANSACTIONNELLE (RPC atomiques, zéro doublon, zéro orphelin)
-- ----------------------------------------------------------------------------
create or replace function public.create_conversation_with_message(
  p_listing_id uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_seller_id uuid;
  v_status text;
  v_conv_id uuid;
  v_inserted boolean := false;
  v_clean_body text := trim(coalesce(p_body, ''));
begin
  if v_uid is null then
    raise exception 'Authentification requise pour envoyer un message.';
  end if;

  select l.seller_id, l.status
    into v_seller_id, v_status
  from public.listings l
  where l.id = p_listing_id;

  if v_seller_id is null then
    raise exception 'Annonce introuvable.';
  end if;

  -- Si une conversation existe déjà, on la retourne directement (pas de doublon)
  select c.id into v_conv_id
  from public.conversations c
  where c.listing_id = p_listing_id and c.buyer_id = v_uid;

  if v_conv_id is not null then
    return v_conv_id;
  end if;

  if v_status <> 'active' then
    raise exception 'Cette annonce n’est plus disponible.';
  end if;

  if v_uid = v_seller_id then
    raise exception 'Vous ne pouvez pas vous envoyer un message sur votre propre annonce.';
  end if;

  if char_length(v_clean_body) < 1 or char_length(v_clean_body) > 2000 then
    raise exception 'Le message doit contenir entre 1 et 2000 caractères.';
  end if;

  insert into public.conversations (listing_id, buyer_id, seller_id, unread_by_buyer, unread_by_seller)
  values (p_listing_id, v_uid, v_seller_id, false, true)
  on conflict (listing_id, buyer_id) do nothing
  returning id into v_conv_id;

  if v_conv_id is not null then
    v_inserted := true;
  else
    select c.id into v_conv_id
    from public.conversations c
    where c.listing_id = p_listing_id and c.buyer_id = v_uid;
  end if;

  if v_inserted then
    insert into public.messages (conversation_id, sender_id, body)
    values (v_conv_id, v_uid, v_clean_body);
  end if;

  return v_conv_id;
end;
$$;

revoke all on function public.create_conversation_with_message(uuid, text) from public;
grant execute on function public.create_conversation_with_message(uuid, text) to authenticated;

create or replace function public.send_message_and_notify(
  p_conversation_id uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_buyer_id uuid;
  v_seller_id uuid;
  v_msg_id uuid;
  v_clean_body text := trim(coalesce(p_body, ''));
begin
  if v_uid is null then
    raise exception 'Authentification requise.';
  end if;

  if char_length(v_clean_body) < 1 or char_length(v_clean_body) > 2000 then
    raise exception 'Le message doit contenir entre 1 et 2000 caractères.';
  end if;

  select c.buyer_id, c.seller_id
    into v_buyer_id, v_seller_id
  from public.conversations c
  where c.id = p_conversation_id;

  if v_buyer_id is null then
    raise exception 'Conversation introuvable.';
  end if;

  if v_uid <> v_buyer_id and v_uid <> v_seller_id then
    raise exception 'Accès refusé à cette conversation.';
  end if;

  insert into public.messages (conversation_id, sender_id, body)
  values (p_conversation_id, v_uid, v_clean_body)
  returning id into v_msg_id;

  update public.conversations
  set
    unread_by_seller = (v_uid = v_buyer_id),
    unread_by_buyer = (v_uid = v_seller_id),
    updated_at = now()
  where id = p_conversation_id;

  return v_msg_id;
end;
$$;

revoke all on function public.send_message_and_notify(uuid, text) from public;
grant execute on function public.send_message_and_notify(uuid, text) to authenticated;

create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_buyer_id uuid;
  v_seller_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentification requise.';
  end if;

  select c.buyer_id, c.seller_id
    into v_buyer_id, v_seller_id
  from public.conversations c
  where c.id = p_conversation_id;

  if v_buyer_id is null then
    return;
  end if;

  if v_uid = v_buyer_id then
    update public.conversations set unread_by_buyer = false where id = p_conversation_id;
  elsif v_uid = v_seller_id then
    update public.conversations set unread_by_seller = false where id = p_conversation_id;
  else
    raise exception 'Accès refusé à cette conversation.';
  end if;
end;
$$;

revoke all on function public.mark_conversation_read(uuid) from public;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 7. STORAGE : Upload listing-photos réservé aux vendeurs/admins actifs
--              (et photo de profil perso sous <uid>/avatar-* pour tout compte actif)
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
        and coalesce(p.suspended, false) = false
        and (
          p.role in ('seller', 'admin')
          or (storage.filename(name)) like 'avatar-%'
        )
    )
  );

-- ----------------------------------------------------------------------------
-- 8. REPORTS : Anti-doublon signalements ouverts (sans rien supprimer)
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
    raise notice 'ATTENTION : % doublon(s) de signalement ouvert détecté(s). Index unique ignoré sans supprimer aucune ligne.', dup_count;
  else
    create unique index if not exists idx_reports_unique_open_per_user
      on public.reports (listing_id, reporter_id)
      where resolved = false and reporter_id is not null;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 9. INDEX DE PERFORMANCE (clés étrangères manquantes)
-- ----------------------------------------------------------------------------
create index if not exists idx_favorites_listing on public.favorites (listing_id);
create index if not exists idx_conversations_listing on public.conversations (listing_id);
create index if not exists idx_reports_listing on public.reports (listing_id);
create index if not exists idx_reports_reporter on public.reports (reporter_id);
create index if not exists idx_listings_region on public.listings (region);

commit;

-- Force PostgREST à recharger immédiatement son cache de schéma
-- (rend public.public_seller_profiles et les RPC immédiatement disponibles)
notify pgrst, 'reload schema';
