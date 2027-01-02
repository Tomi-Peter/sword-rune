-- NET-001 (r126): close public write access to sr_players.
-- Before: anon could PATCH any player row (character/level/party) and
-- select=* exposed pass_hash. After: writes go through SECURITY DEFINER
-- RPCs that verify the account pass_hash (guest rows have empty hash),
-- direct insert/update are revoked, and pass_hash is not selectable.
-- Coop settlement remains sr_resolve_coop (level cap 200 hotfix intact).

create or replace function public.sr_player_public(r public.sr_players)
returns jsonb language sql immutable as $$
  select to_jsonb(r) - 'pass_hash'
$$;

create or replace function public.sr_authenticate(p_name text, p_pass_hash text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.sr_players%rowtype;
begin
  select * into r from public.sr_players where name = p_name;
  if not found then return null; end if;
  if coalesce(r.pass_hash,'') <> '' and r.pass_hash <> coalesce(p_pass_hash,'') then
    raise exception 'invalid credentials';
  end if;
  return public.sr_player_public(r);
end $$;

create or replace function public.sr_register_player(
  p_id text, p_name text, p_pass_hash text, p_friend_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.sr_players%rowtype;
begin
  if length(coalesce(p_name,'')) < 2 or length(p_name) > 12 then
    raise exception 'invalid name';
  end if;
  insert into public.sr_players (id, name, pass_hash, friend_code)
  values (p_id, p_name, coalesce(p_pass_hash,''), p_friend_code)
  returning * into r;
  return public.sr_player_public(r);
end $$;

create or replace function public.sr_player_patch(
  p_id text, p_pass_hash text, p_fields jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.sr_players%rowtype;
begin
  select * into r from public.sr_players where id = p_id;
  if not found then raise exception 'player not found'; end if;
  if coalesce(r.pass_hash,'') <> '' and r.pass_hash <> coalesce(p_pass_hash,'') then
    raise exception 'invalid credentials';
  end if;
  update public.sr_players set
    character = case when p_fields ? 'character' then p_fields->'character' else character end,
    character_version = case when p_fields ? 'character_version'
      then greatest(character_version, (p_fields->>'character_version')::int) else character_version end,
    friends = case when p_fields ? 'friends'
      then p_fields->'friends' else friends end,
    party_code = case when p_fields ? 'party_code' then p_fields->>'party_code' else party_code end,
    level = case when p_fields ? 'level'
      then least(200, greatest(1, (p_fields->>'level')::int)) else level end,
    class_id = case when p_fields ? 'class_id' then p_fields->>'class_id' else class_id end,
    x = case when p_fields ? 'x' then least(1560, greatest(0, (p_fields->>'x')::numeric)) else x end,
    y = case when p_fields ? 'y' then least(16380, greatest(0, (p_fields->>'y')::numeric)) else y end,
    updated_at = now()
  where id = p_id
  returning * into r;
  return public.sr_player_public(r);
end $$;

-- Invite may only pull a player who is not already in a party (no hijack).
create or replace function public.sr_invite_player(p_target_id text, p_party_code text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.sr_players set party_code = p_party_code, updated_at = now()
   where id = p_target_id and party_code is null;
  return found;
end $$;

revoke insert, update on public.sr_players from anon, authenticated;
drop policy if exists sr_players_insert on public.sr_players;
drop policy if exists sr_players_update on public.sr_players;
revoke select on public.sr_players from anon, authenticated;
grant select (id, name, friend_code, character, character_version, friends,
              party_code, level, class_id, x, y, created_at, updated_at)
  on public.sr_players to anon, authenticated;
grant execute on function public.sr_authenticate(text, text) to anon, authenticated;
grant execute on function public.sr_register_player(text, text, text, text) to anon, authenticated;
grant execute on function public.sr_player_patch(text, text, jsonb) to anon, authenticated;
grant execute on function public.sr_invite_player(text, text) to anon, authenticated;
