-- Sword & Rune Phase 5 online (Supabase free project sword-rune, ap-northeast-2)
-- Client uses publishable key only. No secret/service-role key in client or docs.
create table if not exists public.sr_players (
  id text primary key,
  name text unique not null,
  pass_hash text not null default '',
  friend_code text unique not null,
  character jsonb,
  character_version integer not null default 0,
  friends jsonb not null default '[]'::jsonb,
  party_code text,
  level integer not null default 1,
  class_id text not null default 'swordsman',
  x double precision not null default 430,
  y double precision not null default 1010,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create table if not exists public.sr_coop_sessions (
  session_id text primary key,
  party_code text,
  seed bigint not null,
  victory boolean not null,
  rewards jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.sr_players enable row level security;
alter table public.sr_coop_sessions enable row level security;
-- Hobby free-tier guest model: publishable-key clients may read/write player rows.
-- Passwords are stored only as SHA-256 hashes. Tighten with Supabase Auth + auth.uid()
-- policies before any public launch (tracked in docs/development-plan/BACKLOG.md NET-001).
drop policy if exists sr_players_select on public.sr_players;
drop policy if exists sr_players_insert on public.sr_players;
drop policy if exists sr_players_update on public.sr_players;
create policy sr_players_select on public.sr_players for select using (true);
create policy sr_players_insert on public.sr_players for insert with check (true);
create policy sr_players_update on public.sr_players for update using (true) with check (true);
drop policy if exists sr_coop_select on public.sr_coop_sessions;
drop policy if exists sr_coop_insert on public.sr_coop_sessions;
create policy sr_coop_select on public.sr_coop_sessions for select using (true);
create policy sr_coop_insert on public.sr_coop_sessions for insert with check (true);
