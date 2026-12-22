-- ============================================================================
-- DAGABA — VÉRIFICATION DE L'ÉTAT ACTUEL (100 % LECTURE SEULE)
-- Projet : https://cvoyuwifabqwvnsjhxvh.supabase.co
-- À exécuter EN PREMIER dans Supabase Dashboard > SQL Editor > New query.
-- Ne modifie et ne supprime aucune donnée ni aucun objet.
-- ============================================================================

-- 1. Tables présentes dans public et statut RLS
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relname in ('profiles', 'listings', 'favorites', 'conversations', 'messages', 'reports')
order by c.relname;

-- 2. Triggers déjà installés (vérifie notamment trg_protect_conversation_identity)
select
  event_object_table as table_name,
  trigger_name,
  action_timing,
  event_manipulation,
  action_statement
from information_schema.triggers
where trigger_schema = 'public'
order by event_object_table, trigger_name;

-- 3. Contraintes CHECK sur listings (notamment category et photos)
select
  c.conname as constraint_name,
  pg_get_constraintdef(c.oid) as definition
from pg_constraint c
join pg_class t on t.oid = c.conrelid
join pg_namespace n on n.oid = t.relnamespace
where n.nspname = 'public'
  and t.relname = 'listings'
  and c.contype = 'c'
order by c.conname;

-- 4. Vues déjà présentes dans public (public_seller_profiles ?)
select table_name as view_name
from information_schema.views
where table_schema = 'public'
order by table_name;

-- 5. Politiques RLS actuelles (public + storage.objects)
select
  schemaname,
  tablename,
  policyname,
  cmd,
  roles,
  qual,
  with_check
from pg_policies
where schemaname in ('public', 'storage')
  and tablename in ('profiles', 'listings', 'favorites', 'conversations', 'messages', 'reports', 'objects')
order by schemaname, tablename, policyname;

-- 6. Fonctions SECURITY DEFINER présentes dans public
select
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as args,
  p.prosecdef as is_security_definer,
  p.proconfig as settings
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;

-- 7. Index existants sur les tables DAGABA
select
  tablename,
  indexname,
  indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('profiles', 'listings', 'favorites', 'conversations', 'messages', 'reports')
order by tablename, indexname;

-- 8. Vérifier si des signalements ouverts en doublon existent (lecture seule)
select
  listing_id,
  reporter_id,
  count(*) as duplicate_open_reports
from public.reports
where resolved = false and reporter_id is not null
group by listing_id, reporter_id
having count(*) > 1;

-- 9. Compteurs globaux (aucune donnée personnelle affichée)
select 'profiles' as table_name, count(*) as row_count from public.profiles
union all select 'listings', count(*) from public.listings
union all select 'favorites', count(*) from public.favorites
union all select 'conversations', count(*) from public.conversations
union all select 'messages', count(*) from public.messages
union all select 'reports', count(*) from public.reports;
