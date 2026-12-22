-- ============================================================================
-- DAGABA — ÉTAPE 1 : DIAGNOSTIC EN LECTURE SEULE (AUCUNE MODIFICATION)
-- À exécuter AVANT 002_dagaba_security_fixes.sql dans Supabase SQL Editor.
-- Ne modifie ni ne supprime aucune donnée ni aucun objet.
-- ============================================================================

-- 1. Tables présentes dans public
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;

-- 2. Triggers déjà installés sur profiles, listings, conversations, reports
select
  event_object_table as table_name,
  trigger_name,
  action_timing,
  event_manipulation,
  action_statement
from information_schema.triggers
where trigger_schema = 'public'
order by event_object_table, trigger_name;

-- 3. Politiques RLS actuelles (public + storage.objects)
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

-- 4. Vues déjà présentes dans public
select table_name as view_name
from information_schema.views
where table_schema = 'public'
order by table_name;

-- 5. Fonctions présentes dans public et leur mode SECURITY DEFINER
select
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as args,
  p.prosecdef as is_security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;

-- 6. Index existants sur les tables DAGABA
select
  tablename,
  indexname,
  indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('profiles', 'listings', 'favorites', 'conversations', 'messages', 'reports')
order by tablename, indexname;

-- 7. Contrôler si des signalements ouverts en doublon existent déjà (lecture seule)
select
  listing_id,
  reporter_id,
  count(*) as duplicate_open_reports
from public.reports
where resolved = false and reporter_id is not null
group by listing_id, reporter_id
having count(*) > 1;

-- 8. Contrôler le nombre de lignes (sans afficher aucune donnée personnelle)
select 'profiles' as table_name, count(*) as row_count from public.profiles
union all select 'listings', count(*) from public.listings
union all select 'favorites', count(*) from public.favorites
union all select 'conversations', count(*) from public.conversations
union all select 'messages', count(*) from public.messages
union all select 'reports', count(*) from public.reports;
