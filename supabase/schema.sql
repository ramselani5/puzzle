-- Daily Six — database schema.
-- Paste this whole file into the Supabase SQL editor and run it once.
--
-- Two tables: the puzzle of the day, and everyone's results. There are no user
-- accounts; a player is just a display name typed into the browser. That is a
-- deliberate trade for a group of friends — the cost is that anyone could
-- submit under anyone's name, which is a social problem rather than a security
-- one. Row-level security still limits the anon key to exactly two things:
-- reading everything, and adding a score that does not already exist.

/* ------------------------------------------------------------- puzzles */

create table if not exists public.puzzles (
  game        text    not null,
  date        date    not null,
  difficulty  int     not null check (difficulty between 1 and 5),
  data        jsonb   not null,
  created_at  timestamptz not null default now(),
  primary key (game, date)
);

alter table public.puzzles enable row level security;

drop policy if exists "puzzles are readable by anyone" on public.puzzles;
create policy "puzzles are readable by anyone"
  on public.puzzles for select
  using (true);

-- Note: no insert/update policy. Puzzles are written by the seed script using
-- the service role key, which bypasses RLS. The browser can only read.

/* -------------------------------------------------------------- scores */

create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  game        text    not null,
  date        date    not null,
  player      text    not null check (char_length(trim(player)) between 1 and 20),
  time_ms     int     check (time_ms between 0 and 86400000),
  mistakes    int     not null default 0 check (mistakes >= 0),
  won         boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (game, date, player)
);

create index if not exists scores_date_idx on public.scores (date);

alter table public.scores enable row level security;

drop policy if exists "scores are readable by anyone" on public.scores;
create policy "scores are readable by anyone"
  on public.scores for select
  using (true);

-- Inserts are allowed, but only for a plausible recent date. Combined with the
-- unique constraint and the app's "on conflict do nothing", a player's first
-- submission for a day is the one that stands, so nobody can quietly improve
-- their time by replaying.
drop policy if exists "anyone may add a score for a recent day" on public.scores;
create policy "anyone may add a score for a recent day"
  on public.scores for insert
  with check (
    date between (current_date - interval '2 days') and (current_date + interval '1 day')
  );

-- Deliberately no update or delete policy: scores are append-only from the app.
