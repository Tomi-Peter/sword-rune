-- ============================================================================
-- Stage 14.5 DRAFT — Kakao (Supabase Auth) cloud save: per-user save table,
-- auth.uid() RLS and an optimistic-lock write RPC.
--
-- STATUS: DRAFT ONLY. This file has NOT been applied to the production
-- Supabase project from the PR that added it. Apply it from the Supabase
-- SQL editor (or `supabase db push`) only after review and owner approval.
--
-- Scope:
--   * NEW table public.sr_cloud_saves — one row per auth user (auth.users.id).
--   * RLS: a row is visible/writable only when auth.uid() = user_id.
--     anon has no table privilege at all (authenticated only).
--   * RPC public.sr_cloud_save_put(...) — optimistic lock (expected_revision):
--       - no row + expected 0            -> insert revision 1
--       - row.revision = expected        -> update revision + 1
--       - row.revision <> expected       -> {"ok":false,"conflict":true,"current":{...}}
--       - a lower revision can never overwrite a higher one; the client also
--         rejects a response whose revision did not advance.
--   * Payload guard: save_data is capped (512 KiB) for the Hobby free tier.
--   * Existing tables (sr_players, sr_coop_sessions) and their functions are
--     untouched.
--
-- Dashboard settings needed before live use (owner action, secrets stay in
-- the Supabase dashboard and are never stored in this repository):
--   1. Authentication > Providers > Kakao: enable; enter the Kakao REST API
--      key as Client ID and the Kakao "Client Secret" (if enabled in the
--      Kakao developer console) as the secret.
--   2. Authentication > URL Configuration: Site URL = the game's public URL;
--      add Redirect URLs for the public URL and any local/QA URL.
--      The Kakao console callback URL is
--      https://<project-ref>.supabase.co/auth/v1/callback
--   3. Authentication > URL Configuration / Auth Flow: the lightweight client
--      reads the implicit-flow tokens from the redirect URL hash. If the
--      project is set to PKCE, switch to Implicit or handle ?code= separately.
-- ============================================================================

create table if not exists public.sr_cloud_saves (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  revision    integer not null default 1 check (revision >= 1),
  checksum    text not null check (char_length(checksum) between 8 and 64),
  summary     jsonb not null default '{}'::jsonb,
  save_data   jsonb not null,
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  constraint sr_cloud_saves_payload_size check (pg_column_size(save_data) <= 524288)
);

comment on table public.sr_cloud_saves is
  'Stage 14.5 cloud save — one row per Supabase Auth user (Kakao). RLS: auth.uid() = user_id only.';

alter table public.sr_cloud_saves enable row level security;

-- Recreate policies idempotently.
drop policy if exists sr_cloud_saves_select_own on public.sr_cloud_saves;
drop policy if exists sr_cloud_saves_insert_own on public.sr_cloud_saves;
drop policy if exists sr_cloud_saves_update_own on public.sr_cloud_saves;

create policy sr_cloud_saves_select_own on public.sr_cloud_saves
  for select to authenticated
  using (auth.uid() = user_id);

create policy sr_cloud_saves_insert_own on public.sr_cloud_saves
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy sr_cloud_saves_update_own on public.sr_cloud_saves
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- No delete policy: a cloud save is never removed by the client (account
-- deletion cascades through auth.users). anon keeps zero privileges.
revoke all on public.sr_cloud_saves from anon, public;
revoke all on public.sr_cloud_saves from authenticated;
grant select, insert, update on public.sr_cloud_saves to authenticated;

-- Optimistic-lock write. SECURITY INVOKER: RLS above still applies, so the
-- function can only ever touch the caller's own row (auth.uid() = user_id).
create or replace function public.sr_cloud_save_put(
  p_expected_revision integer,
  p_checksum text,
  p_summary jsonb,
  p_save_data jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  r public.sr_cloud_saves%rowtype;
  v_rev integer;
begin
  if v_uid is null then
    raise exception 'unauthenticated' using errcode = '28000';
  end if;
  if p_expected_revision is null or p_expected_revision < 0 then
    raise exception 'invalid expected revision' using errcode = '22023';
  end if;
  if p_checksum is null or char_length(p_checksum) not between 8 and 64 then
    raise exception 'invalid checksum' using errcode = '22023';
  end if;
  if p_save_data is null or jsonb_typeof(p_save_data) <> 'object' then
    raise exception 'invalid save data' using errcode = '22023';
  end if;
  if pg_column_size(p_save_data) > 524288 then
    raise exception 'save too large' using errcode = '54000';
  end if;

  select * into r from public.sr_cloud_saves where user_id = v_uid for update;

  if not found then
    if p_expected_revision <> 0 then
      -- Caller expected an existing row that is not there (deleted elsewhere).
      return jsonb_build_object('ok', false, 'conflict', true, 'current', null);
    end if;
    insert into public.sr_cloud_saves (user_id, revision, checksum, summary, save_data)
    values (v_uid, 1, p_checksum, coalesce(p_summary, '{}'::jsonb), p_save_data)
    returning * into r;
  else
    if r.revision <> p_expected_revision then
      -- Never overwrite a newer (or different) revision: hand the caller the
      -- current record so the client can show the comparison card.
      return jsonb_build_object(
        'ok', false, 'conflict', true,
        'current', jsonb_build_object(
          'revision', r.revision, 'checksum', r.checksum, 'summary', r.summary,
          'save_data', r.save_data, 'updated_at', r.updated_at));
    end if;
    v_rev := r.revision + 1;
    update public.sr_cloud_saves
       set revision = v_rev,
           checksum = p_checksum,
           summary = coalesce(p_summary, '{}'::jsonb),
           save_data = p_save_data,
           updated_at = now()
     where user_id = v_uid and revision = p_expected_revision
    returning * into r;
    if not found then
      -- Lost the race between the SELECT ... FOR UPDATE and UPDATE (cannot
      -- happen under the row lock, kept as a belt-and-braces conflict answer).
      return jsonb_build_object('ok', false, 'conflict', true, 'current', null);
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'record', jsonb_build_object(
      'revision', r.revision, 'checksum', r.checksum, 'summary', r.summary,
      'save_data', r.save_data, 'updated_at', r.updated_at));
end;
$$;

revoke all on function public.sr_cloud_save_put(integer, text, jsonb, jsonb) from public, anon;
grant execute on function public.sr_cloud_save_put(integer, text, jsonb, jsonb) to authenticated;

-- Rollback (manual, if this draft must be removed before any row exists):
--   drop function if exists public.sr_cloud_save_put(integer, text, jsonb, jsonb);
--   drop table if exists public.sr_cloud_saves;
