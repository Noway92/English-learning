-- Migration v2 pour vocab-app (100 % additive et idempotente).
-- À coller manuellement dans Supabase > SQL Editor du projet partagé avec manga-reader,
-- AVANT la mise en production de la v2 (la v1 reste entièrement compatible après exécution).
--
-- ============================================================================
-- PRÉ-VÉRIFICATIONS LECTURE SEULE (à exécuter avant la migration)
-- ============================================================================
-- 1. Colonnes et valeurs par défaut actuelles de `vocabulary` :
--    select column_name, data_type, is_nullable, column_default
--    from information_schema.columns
--    where table_schema = 'public' and table_name = 'vocabulary'
--    order by ordinal_position;
--
-- 2. Liste des tables de `public` (vérifier l'absence de collision `vocab_*` avec manga-reader) :
--    select tablename from pg_tables where schemaname = 'public' order by tablename;
--
-- 3. Volume actuel de `vocabulary` et lignes avec `next_review_at is null` :
--    select count(*) as total, count(*) filter (where next_review_at is null) as null_next_review
--    from vocabulary;
-- ============================================================================

-- 1. Colonnes additives sur `vocabulary` (exemples, notes et métadonnées SRS SM-2)
alter table vocabulary add column if not exists example_en text;
alter table vocabulary add column if not exists example_fr text;
alter table vocabulary add column if not exists notes text;
alter table vocabulary add column if not exists srs_interval integer not null default 0 check (srs_interval >= 0);
alter table vocabulary add column if not exists srs_ease real not null default 2.5 check (srs_ease >= 1.3);
alter table vocabulary add column if not exists srs_reps integer not null default 0 check (srs_reps >= 0);
alter table vocabulary add column if not exists last_reviewed_at timestamptz;

alter table vocabulary alter column next_review_at set default now();

-- Backfill des dates de révision manquantes (sans toucher aux dates existantes)
update vocabulary
set next_review_at = coalesce(created_at, now())
where next_review_at is null;

-- Backfill SM-2 idempotent des mots v1 (sans modifier `next_review_at`)
update vocabulary
set
  srs_reps = case understanding
    when 'medium' then 1
    when 'good' then 2
    when 'perfect' then 4
  end,
  srs_interval = case understanding
    when 'medium' then 3
    when 'good' then 7
    when 'perfect' then 30
  end
where srs_reps = 0
  and last_reviewed_at is null
  and understanding in ('medium', 'good', 'perfect');

create index if not exists vocab_idx_vocabulary_user_next_review
  on vocabulary (user_id, next_review_at);

-- 2. Suivi d'activité quotidienne (streak et objectif du jour)
create table if not exists vocab_daily_activity (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  activity_date date not null,
  reviews_count integer not null default 0 check (reviews_count >= 0),
  practice_count integer not null default 0 check (practice_count >= 0),
  primary key (user_id, activity_date)
);

alter table vocab_daily_activity enable row level security;
drop policy if exists "vocab_daily_activity proprio" on vocab_daily_activity;
create policy "vocab_daily_activity proprio"
  on vocab_daily_activity
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Progression des modules de pratique (phrasal verbs / grammaire)
create table if not exists vocab_item_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  module text not null check (module in ('phrasal_verbs', 'grammar')),
  item_id text not null,
  status text not null default 'learning' check (status in ('learning', 'mastered')),
  attempts integer not null default 0 check (attempts >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  last_practiced_at timestamptz not null default now(),
  primary key (user_id, module, item_id)
);

alter table vocab_item_progress enable row level security;
drop policy if exists "vocab_item_progress proprio" on vocab_item_progress;
create policy "vocab_item_progress proprio"
  on vocab_item_progress
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. RPC atomique d'incrément d'activité quotidienne (exécutée sous RLS de l'utilisateur courant)
create or replace function public.vocab_record_activity(
  p_date date,
  p_reviews integer default 0,
  p_practice integer default 0
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if p_date is null or p_reviews is null or p_practice is null or p_reviews < 0 or p_practice < 0 then
    raise exception 'Invalid arguments';
  end if;

  insert into vocab_daily_activity (user_id, activity_date, reviews_count, practice_count)
  values (auth.uid(), p_date, p_reviews, p_practice)
  on conflict (user_id, activity_date)
  do update set
    reviews_count = vocab_daily_activity.reviews_count + excluded.reviews_count,
    practice_count = vocab_daily_activity.practice_count + excluded.practice_count;
end;
$$;

revoke all on function public.vocab_record_activity(date, integer, integer) from public, anon;
grant execute on function public.vocab_record_activity(date, integer, integer) to authenticated;
