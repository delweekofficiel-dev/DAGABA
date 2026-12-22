-- ============================================================================
-- DAGABA — Migration PostgreSQL, Auth, Storage & RLS (Supabase)
-- À exécuter dans : Supabase Dashboard > SQL Editor > New query
-- Idempotent : peut être relancé sans casser la base.
-- SÉCURITÉ : Aucune clé service_role n'est utilisée côté frontend.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLE PROFILES (liée à auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'buyer' check (role in ('buyer', 'seller', 'admin')),
  name text not null check (char_length(trim(name)) between 1 and 120),
  farm_name text check (farm_name is null or char_length(farm_name) <= 120),
  phone text not null default '' check (phone = '' or phone ~ '^[0-9]{8}$'),
  city text not null default 'Bamako' check (char_length(city) between 1 and 80),
  neighborhood text check (neighborhood is null or char_length(neighborhood) <= 120),
  verified boolean not null default false,
  verification_pending boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. TABLE LISTINGS (annonces d'animaux)
-- ----------------------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('chevre', 'mouton', 'boeuf', 'poulet', 'lapin')),
  title text not null check (char_length(trim(title)) between 3 and 120),
  breed text not null check (char_length(trim(breed)) between 1 and 80),
  age text not null check (char_length(trim(age)) between 1 and 60),
  sex text not null check (sex in ('male', 'femelle', 'mixte')),
  weight_kg numeric(8, 2) check (weight_kg is null or (weight_kg > 0 and weight_kg <= 5000)),
  sale_mode text not null default 'unite' check (sale_mode in ('unite', 'lot')),
  quantity integer not null default 1 check (quantity >= 1 and quantity <= 100000),
  price_fcfa integer not null check (price_fcfa > 0 and price_fcfa <= 500000000),
  city text not null check (char_length(city) between 1 and 80),
  neighborhood text check (neighborhood is null or char_length(neighborhood) <= 120),
  description text not null default '' check (char_length(description) <= 2000),
  photos text[] not null default '{}'::text[] check (cardinality(photos) <= 6),
  video_url text check (video_url is null or video_url = '' or video_url ~* '^https?://'),
  vaccinated boolean not null default false,
  vet_certificate boolean not null default false,
  status text not null default 'active' check (status in ('active', 'vendu', 'retire')),
  views integer not null default 0 check (views >= 0),
  legal_confirmed boolean not null default true,
  legacy_local_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_listings_status_created on public.listings (status, created_at desc);
create index if not exists idx_listings_category on public.listings (category);
create index if not exists idx_listings_city on public.listings (city);
create index if not exists idx_listings_seller on public.listings (seller_id);

-- ----------------------------------------------------------------------------
-- 3. TABLE FAVORITES
-- ----------------------------------------------------------------------------
create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- ----------------------------------------------------------------------------
-- 4. TABLES CONVERSATIONS & MESSAGES
-- ----------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  unread_by_buyer boolean not null default false,
  unread_by_seller boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (listing_id, buyer_id)
);

create index if not exists idx_conversations_buyer on public.conversations (buyer_id, updated_at desc);
create index if not exists idx_conversations_seller on public.conversations (seller_id, updated_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation on public.messages (conversation_id, created_at asc);

-- ----------------------------------------------------------------------------
-- 5. TABLE REPORTS (signalements & modération)
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text not null check (reason in ('espece_protegee', 'maltraitance', 'fausse_annonce', 'arnaque', 'autre')),
  details text not null default '' check (char_length(details) <= 1000),
  resolved boolean not null default false,
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_resolved on public.reports (resolved, created_at desc);

-- ----------------------------------------------------------------------------
-- 6. FONCTIONS & TRIGGERS DE SÉCURITÉ
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_listings_updated_at on public.listings;
create trigger trg_listings_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

-- Helper RLS : vérifie si l'utilisateur courant est administrateur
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

-- Empêche un utilisateur non-admin d'auto-promouvoir son rôle ou son badge verified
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

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();

-- Crée automatiquement un profil à l'inscription Supabase Auth
-- (un client ne peut JAMAIS s'inscrire comme 'admin')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role text;
  raw_phone text;
  safe_phone text;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'buyer');
  if requested_role = 'seller' then
    safe_role := 'seller';
  else
    safe_role := 'buyer';
  end if;

  raw_phone := regexp_replace(coalesce(new.raw_user_meta_data ->> 'phone', ''), '\D', '', 'g');
  if length(raw_phone) >= 11 and left(raw_phone, 3) = '223' then
    safe_phone := substr(raw_phone, 4, 8);
  elsif length(raw_phone) = 8 then
    safe_phone := raw_phone;
  else
    safe_phone := '';
  end if;

  insert into public.profiles (id, role, name, farm_name, phone, city)
  values (
    new.id,
    safe_role,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(coalesce(new.email, 'Membre'), '@', 1)),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'farm_name', '')), ''),
    safe_phone,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'city'), ''), 'Bamako')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Incrément sécurisé du compteur de vues sans ouvrir UPDATE sur listings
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

-- ----------------------------------------------------------------------------
-- 7. ACTIVATION ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.favorites enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

-- PROFILES
drop policy if exists "profiles_select_public" on public.profiles;
create policy "profiles_select_public" on public.profiles
  for select using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id and role in ('buyer', 'seller') and verified = false);

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- LISTINGS
drop policy if exists "listings_select_public" on public.listings;
create policy "listings_select_public" on public.listings
  for select using (
    status in ('active', 'vendu')
    or seller_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "listings_insert_seller_or_admin" on public.listings;
create policy "listings_insert_seller_or_admin" on public.listings
  for insert with check (
    auth.uid() = seller_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('seller', 'admin')
    )
  );

drop policy if exists "listings_update_owner_or_admin" on public.listings;
create policy "listings_update_owner_or_admin" on public.listings
  for update using (auth.uid() = seller_id or public.is_admin())
  with check (auth.uid() = seller_id or public.is_admin());

drop policy if exists "listings_delete_owner_or_admin" on public.listings;
create policy "listings_delete_owner_or_admin" on public.listings
  for delete using (auth.uid() = seller_id or public.is_admin());

-- FAVORITES
drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own" on public.favorites
  for select using (auth.uid() = user_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own" on public.favorites
  for insert with check (auth.uid() = user_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own" on public.favorites
  for delete using (auth.uid() = user_id);

-- CONVERSATIONS
drop policy if exists "conversations_select_participants" on public.conversations;
create policy "conversations_select_participants" on public.conversations
  for select using (
    auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin()
  );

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

drop policy if exists "conversations_update_participants" on public.conversations;
create policy "conversations_update_participants" on public.conversations
  for update using (
    auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin()
  )
  with check (
    auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin()
  );

-- MESSAGES
drop policy if exists "messages_select_participants" on public.messages;
create policy "messages_select_participants" on public.messages
  for select using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "messages_insert_participants" on public.messages;
create policy "messages_insert_participants" on public.messages
  for insert with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

-- REPORTS
drop policy if exists "reports_insert_authenticated" on public.reports;
create policy "reports_insert_authenticated" on public.reports
  for insert with check (auth.uid() = reporter_id);

drop policy if exists "reports_select_admin_or_reporter" on public.reports;
create policy "reports_select_admin_or_reporter" on public.reports
  for select using (public.is_admin() or auth.uid() = reporter_id);

drop policy if exists "reports_update_admin" on public.reports;
create policy "reports_update_admin" on public.reports
  for update using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "reports_delete_admin" on public.reports;
create policy "reports_delete_admin" on public.reports
  for delete using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 8. REALTIME (messagerie instantanée entre deux téléphones)
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 9. SUPABASE STORAGE (bucket photos annonces)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-photos',
  'listing-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "listing_photos_public_read" on storage.objects;
create policy "listing_photos_public_read" on storage.objects
  for select using (bucket_id = 'listing-photos');

drop policy if exists "listing_photos_owner_insert" on storage.objects;
create policy "listing_photos_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "listing_photos_owner_update" on storage.objects;
create policy "listing_photos_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'listing-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "listing_photos_owner_delete" on storage.objects;
create policy "listing_photos_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- ----------------------------------------------------------------------------
-- PROMOTION DU PREMIER ADMINISTRATEUR (à exécuter manuellement après inscription) :
-- update public.profiles set role = 'admin', verified = true
-- where id = (select id from auth.users where email = 'VOTRE_EMAIL@EXEMPLE.COM');
-- ----------------------------------------------------------------------------
