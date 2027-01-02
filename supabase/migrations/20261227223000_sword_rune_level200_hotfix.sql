-- LEVEL_200 hotfix: sr_resolve_coop must never clamp a Lv.31+ (now Lv.200)
-- character down to 30. Level cap 200 + transcend EXP curve (spec 2.8/8.6).
-- GP-007 level-gap EXP penalty preserved.
-- NET-001: server-authoritative co-op resolution.
-- The client may only *request* a coop run; party membership, combat,
-- rewards and character settlement are decided here (SECURITY DEFINER),
-- never from client-supplied levels/rewards. Direct inserts into
-- sr_coop_sessions are revoked so sessions cannot be forged.
-- Idempotency: session_id is the idempotency key; a repeat call returns
-- the stored result without paying rewards twice.

create or replace function public.sr_resolve_coop(
  p_party_code text,
  p_requester_id text,
  p_idempotency_key text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  existing public.sr_coop_sessions%rowtype;
  member record;
  members jsonb := '[]'::jsonb;
  member_count int := 0;
  seed bigint;
  waves jsonb := '[
    {"name":"심연 해골기사 무리","hp":340,"atk":28,"def":10,"spd":58,"gold":90,"exp":70,"essence":4,"level":14},
    {"name":"정예 룬 고블린","hp":500,"atk":36,"def":14,"spd":66,"gold":140,"exp":110,"essence":6,"level":15},
    {"name":"심연의 룬 군주","hp":900,"atk":46,"def":18,"spd":62,"gold":320,"exp":260,"essence":14,"level":18}
  ]'::jsonb;
  wave jsonb;
  wi int;
  foe_hp numeric;
  foe_gauge numeric;
  events jsonb := '[]'::jsonb;
  rewards jsonb := '{}'::jsonb;
  t numeric := 0;
  waves_cleared int := 0;
  victory boolean := true;
  guard int;
  i int;
  m jsonb;
  skill boolean;
  dmg int;
  crit boolean;
  alive_idx int[];
  target_i int;
  new_char jsonb;
  lv int;
  exp_left int;
  need int;
begin
  if p_party_code is null or p_requester_id is null
     or p_idempotency_key is null or length(p_idempotency_key) < 8 then
    raise exception 'invalid coop request';
  end if;

  select * into existing from public.sr_coop_sessions
   where session_id = p_idempotency_key;
  if found then
    return jsonb_build_object(
      'sessionId', existing.session_id, 'victory', existing.victory,
      'wavesCleared', coalesce((existing.rewards->'_wavesCleared')::int, 0),
      'events', coalesce(existing.rewards->'_events', '[]'::jsonb),
      'rewards', existing.rewards - '_wavesCleared' - '_events',
      'idempotent', true);
  end if;

  -- Party membership comes from the server table only.
  for member in
    select id, name,
           least(200, greatest(1, coalesce((character->>'level')::int, level, 1))) as lvl,
           coalesce(character->>'classId', class_id, 'swordsman') as class_id,
           character
      from public.sr_players
     where party_code = p_party_code
     order by created_at
     limit 4
  loop
    member_count := member_count + 1;
    members := members || jsonb_build_object(
      'id', member.id, 'name', member.name, 'level', member.lvl,
      'classId', member.class_id,
      'maxHp', round((120 + (member.lvl - 1) * 22) *
        case member.class_id when 'guardian' then 1.35 when 'mage' then 0.85 else 1 end),
      'hp', round((120 + (member.lvl - 1) * 22) *
        case member.class_id when 'guardian' then 1.35 when 'mage' then 0.85 else 1 end),
      'atk', 18 + (member.lvl - 1) * 4,
      'def', 6 + (member.lvl - 1) * 2,
      'spd', 62 + (member.lvl - 1) * 2,
      'gauge', 0);
    rewards := rewards || jsonb_build_object(member.id,
      jsonb_build_object('gold', 0, 'exp', 0, 'essence', 0));
  end loop;

  if member_count < 2 then
    raise exception 'coop requires a party of at least 2';
  end if;
  if not exists (select 1 from jsonb_array_elements(members) e
                  where e->>'id' = p_requester_id) then
    raise exception 'requester is not in this party';
  end if;

  seed := abs(hashtext(p_idempotency_key))::bigint;
  perform setseed((seed % 100000) / 100000.0);

  for wi in 0 .. jsonb_array_length(waves) - 1 loop
    wave := waves -> wi;
    foe_hp := round((wave->>'hp')::numeric * (1 + greatest(0, member_count - 1) * 0.55));
    foe_gauge := 0;
    for i in 0 .. member_count - 1 loop
      members := jsonb_set(members, array[i::text, 'gauge'], '0'::jsonb);
    end loop;
    events := events || jsonb_build_object('t', t,
      'text', (wi + 1) || '웨이브 — ' || (wave->>'name') || ' 등장! (체력 ' || foe_hp::int || ')');
    guard := 0;
    while foe_hp > 0 and guard < 4000 loop
      guard := guard + 1;
      t := t + 0.1;
      exit when not exists (
        select 1 from jsonb_array_elements(members) e where (e->>'hp')::numeric > 0);
      foe_gauge := least(100, foe_gauge + (wave->>'spd')::numeric * 0.55 * 0.1);
      for i in 0 .. member_count - 1 loop
        m := members -> i;
        if (m->>'hp')::numeric > 0 then
          m := jsonb_set(m, '{gauge}',
            to_jsonb(least(100, (m->>'gauge')::numeric + (m->>'spd')::numeric * 0.55 * 0.1)));
          members := jsonb_set(members, array[i::text], m);
        end if;
      end loop;
      for i in 0 .. member_count - 1 loop
        m := members -> i;
        continue when (m->>'hp')::numeric <= 0 or (m->>'gauge')::numeric < 100 or foe_hp <= 0;
        members := jsonb_set(members, array[i::text, 'gauge'], '0'::jsonb);
        skill := random() < 0.3;
        crit := random() < 0.15;
        dmg := greatest(1, round(
          ((m->>'atk')::numeric * case when skill then 1.9 else 1 end
            - (wave->>'def')::numeric * 0.6) * (0.9 + random() * 0.2)
          * case when crit then 1.8 else 1 end));
        foe_hp := foe_hp - dmg;
        events := events || jsonb_build_object('t', t, 'text',
          (m->>'name') || '의 ' || case when skill then '룬 스킬' else '공격' end
          || '! ' || (wave->>'name') || '에게 ' || dmg || ' 피해'
          || case when crit then ' (치명타!)' else '' end);
      end loop;
      if foe_hp > 0 and foe_gauge >= 100 then
        foe_gauge := 0;
        select array_agg(idx) into alive_idx
          from jsonb_array_elements(members) with ordinality as e(elem, ord)
          cross join lateral (select (ord - 1)::int as idx) s
         where (elem->>'hp')::numeric > 0;
        if alive_idx is not null then
          target_i := alive_idx[1 + floor(random() * array_length(alive_idx, 1))::int];
          m := members -> target_i;
          dmg := greatest(1, round(
            ((wave->>'atk')::numeric - (m->>'def')::numeric * 0.6)
            * (0.9 + random() * 0.2)));
          members := jsonb_set(members, array[target_i::text, 'hp'],
            to_jsonb((m->>'hp')::numeric - dmg));
          events := events || jsonb_build_object('t', t, 'text',
            (wave->>'name') || '의 반격! ' || (m->>'name') || '에게 ' || dmg || ' 피해');
        end if;
      end if;
    end loop;

    if foe_hp > 0 then
      victory := false;
      events := events || jsonb_build_object('t', t,
        'text', '파티가 전멸했다. 던전에서 후퇴한다.');
      exit;
    end if;

    waves_cleared := waves_cleared + 1;
    events := events || jsonb_build_object('t', t,
      'text', (wave->>'name') || ' 격파!');
    for i in 0 .. member_count - 1 loop
      m := members -> i;
      members := jsonb_set(members, array[i::text, 'hp'], to_jsonb(
        case when (m->>'hp')::numeric <= 0
             then round((m->>'maxHp')::numeric * 0.4)
             else least((m->>'maxHp')::numeric,
                        (m->>'hp')::numeric + round((m->>'maxHp')::numeric * 0.35)) end));
      rewards := jsonb_set(rewards, array[m->>'id'], jsonb_build_object(
        'gold', (rewards -> (m->>'id') ->> 'gold')::int + (wave->>'gold')::int,
        'exp', (rewards -> (m->>'id') ->> 'exp')::int + greatest(1, round((wave->>'exp')::numeric *
          case when (m->>'level')::int - (wave->>'level')::int <= 3 then 1
               when (m->>'level')::int - (wave->>'level')::int <= 7 then 0.8
               when (m->>'level')::int - (wave->>'level')::int <= 12 then 0.5
               when (m->>'level')::int - (wave->>'level')::int <= 19 then 0.2
               when (m->>'level')::int - (wave->>'level')::int <= 29 then 0.05
               else 0.01 end))::int,
        'essence', (rewards -> (m->>'id') ->> 'essence')::int + (wave->>'essence')::int));
    end loop;
  end loop;

  if victory then
    events := events || jsonb_build_object('t', t,
      'text', '협동 던전 클리어! 보상은 서버에서 정산됐다.');
  end if;

  insert into public.sr_coop_sessions (session_id, party_code, seed, victory, rewards)
  values (p_idempotency_key, p_party_code, seed, victory,
          rewards || jsonb_build_object('_wavesCleared', waves_cleared, '_events', events))
  on conflict (session_id) do nothing;

  -- Settle rewards into each member's stored character exactly once
  -- (only reached on the first, non-idempotent execution).
  for i in 0 .. member_count - 1 loop
    m := members -> i;
    select character into new_char from public.sr_players where id = m->>'id';
    if new_char is not null then
      lv := least(200, greatest(1, coalesce((new_char->>'level')::int, 1)));
      exp_left := coalesce((new_char->>'exp')::int, 0)
        + (rewards -> (m->>'id') ->> 'exp')::int;
      loop
        exit when lv >= 200;
        need := case when lv <= 100 then round(60 * power(lv, 1.45))
                     else round(60 * power(lv, 1.45) *
                       (14 + 21 * power((lv - 100) / 100.0, 1.1))) end;
        exit when exp_left < need;
        exp_left := exp_left - need;
        lv := lv + 1;
      end loop;
      if lv >= 200 then exp_left := 0; end if;
      new_char := new_char || jsonb_build_object(
        'level', lv, 'exp', exp_left,
        'gold', coalesce((new_char->>'gold')::int, 0) + (rewards -> (m->>'id') ->> 'gold')::int,
        'essence', coalesce((new_char->>'essence')::int, 0) + (rewards -> (m->>'id') ->> 'essence')::int);
      update public.sr_players
         set character = new_char, level = lv,
             character_version = character_version + 1, updated_at = now()
       where id = m->>'id';
    end if;
  end loop;

  return jsonb_build_object(
    'sessionId', p_idempotency_key, 'victory', victory,
    'wavesCleared', waves_cleared, 'events', events, 'rewards', rewards,
    'idempotent', false);
end;
$$;

revoke insert on public.sr_coop_sessions from anon, authenticated;
drop policy if exists sr_coop_insert on public.sr_coop_sessions;
grant execute on function public.sr_resolve_coop(text, text, text) to anon, authenticated;
