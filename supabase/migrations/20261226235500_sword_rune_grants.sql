-- PostgREST roles need table privileges in addition to RLS policies.
grant select, insert, update on public.sr_players to anon, authenticated;
grant select, insert on public.sr_coop_sessions to anon, authenticated;
