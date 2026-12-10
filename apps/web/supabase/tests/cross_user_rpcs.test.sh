#!/usr/bin/env bash
# Local test for migrations/20261203120000_contain_cross_user_rpcs.sql
# (SEC-RPC-1). Same approach as kori_app_access.test.sh: a THROWAWAY Postgres
# cluster in a temp directory, the minimum of Supabase recreated (roles,
# auth.jwt(), auth.uid(), auth.users) plus Orbit's goals tables with their
# live RLS policies, synthetic users only. Never connects to the live database.
#
#   1. Install the live definitions (the rollback file holds them verbatim)
#      and prove the cross-user chain works - the test must see the leak.
#   2. Apply the migration twice; every link is refused, normal use works.
#   3. Apply the rollback; the leak is back (the rollback really restores).
#   4. Apply the migration again from that state.
#
# Needs initdb, pg_ctl and psql on PATH. Listens on 127.0.0.1 only.
#
#   bash apps/web/supabase/tests/cross_user_rpcs.test.sh
set -euo pipefail

HERE="$(cd "$(dirname "$0")/.." && pwd)"
MIGRATION="$HERE/migrations/20261203120000_contain_cross_user_rpcs.sql"
ROLLBACK="$HERE/rollbacks/20261203120000_contain_cross_user_rpcs.down.sql"
DIR="$(mktemp -d)"
PORT="${PGTEST_PORT:-55434}"
if command -v cygpath >/dev/null 2>&1; then
  DATA="$(cygpath -w "$DIR/data")"; LOG="$(cygpath -w "$DIR/pg.log")"
  MIGRATION="$(cygpath -w "$MIGRATION")"; ROLLBACK="$(cygpath -w "$ROLLBACK")"
else
  DATA="$DIR/data"; LOG="$DIR/pg.log"
fi
trap 'pg_ctl -D "$DATA" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"' EXIT

initdb -D "$DATA" -U postgres -A trust --locale=C -E UTF8 >/dev/null
pg_ctl -D "$DATA" -o "-p $PORT -c listen_addresses=127.0.0.1 -c lc_messages=C" -l "$LOG" -w start >/dev/null
q() { psql -h 127.0.0.1 -p "$PORT" -U postgres -X -q -v ON_ERROR_STOP=1 "$@"; }
apply() { PGOPTIONS="-c client_min_messages=warning" q -f "$1"; }

# --- Supabase stand-in, Orbit's tables and their live policies (2026-12-03) ---
q <<'SQL'
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text, created_at timestamptz not null default now());
create function auth.jwt() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

create table public.user_profiles (id uuid primary key references auth.users, display_name text, avatar_url text);
create table public.goals (
  id uuid primary key default gen_random_uuid(), user_id uuid not null, title text not null,
  status text default 'active', share_code uuid default gen_random_uuid(),
  is_public boolean not null default false, public_slug text);
create table public.goal_members (
  id uuid primary key default gen_random_uuid(), goal_id uuid, user_id uuid, role text,
  joined_at timestamptz default now(), last_seen timestamptz, unique (goal_id, user_id));
create table public.notifications (
  id uuid primary key default gen_random_uuid(), type text not null, goal_id uuid,
  sender_id uuid not null, receiver_id uuid not null, payload jsonb default '{}',
  invitation_status text, read_at timestamptz, url text, created_at timestamptz not null default now());
create table public.tasks (
  id uuid primary key default gen_random_uuid(), goal_id uuid, user_id uuid not null, title text not null);

alter table public.user_profiles enable row level security;
alter table public.goals enable row level security;
alter table public.goal_members enable row level security;
alter table public.notifications enable row level security;
alter table public.tasks enable row level security;
grant select, insert, update, delete on all tables in schema public to authenticated;

CREATE OR REPLACE FUNCTION public.user_is_goal_member(p_goal_id uuid)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  return exists (select 1 from goal_members where goal_id = p_goal_id and user_id = auth.uid());
end; $function$;
CREATE OR REPLACE FUNCTION public.is_goal_creator(p_goal_id uuid)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  return exists (select 1 from goal_members
    where goal_id = p_goal_id and user_id = auth.uid() and role = 'creator');
end; $function$;
CREATE OR REPLACE FUNCTION public.is_goal_creator(p_goal_id uuid, p_user_id uuid)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  return exists (select 1 from goal_members
    where goal_id = p_goal_id and user_id = p_user_id and role = 'creator');
end; $function$;
CREATE OR REPLACE FUNCTION public.join_goal(p_goal_id uuid, p_user_id uuid, p_role text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_caller uuid := auth.uid();
  v_is_owner boolean;
  v_role text;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  SELECT (user_id = v_caller) INTO v_is_owner FROM goals WHERE id = p_goal_id;
  IF v_is_owner IS NULL THEN
    RAISE EXCEPTION 'Goal not found';
  END IF;
  v_role := CASE WHEN v_is_owner THEN 'creator' ELSE 'member' END;
  INSERT INTO goal_members (goal_id, user_id, role)
  VALUES (p_goal_id, v_caller, v_role)
  ON CONFLICT (goal_id, user_id) DO NOTHING;
END;
$function$;

create policy "Users can view their own profile" on public.user_profiles for select using ((select auth.uid()) = id);
create policy "Goals viewable by public, owner, or members" on public.goals for select using (
  (is_public = true) or (user_id = (select auth.uid()))
  or exists (select 1 from public.goal_members where goal_members.goal_id = goals.id and goal_members.user_id = (select auth.uid())));
create policy "Users can view goal members" on public.goal_members for select using (public.user_is_goal_member(goal_id));
create policy "Users can insert themselves as members" on public.goal_members for insert with check ((select auth.uid()) = user_id);
create policy "Members can leave or creators can remove" on public.goal_members for delete using ((user_id = (select auth.uid())) or public.is_goal_creator(goal_id));
create policy notifications_select_receiver on public.notifications for select using ((select auth.uid()) = receiver_id);
create policy "Users can view tasks from accessible goals" on public.tasks for select using (
  ((select auth.uid()) = user_id)
  or exists (select 1 from public.goals where goals.id = tasks.goal_id and goals.user_id = (select auth.uid()))
  or exists (select 1 from public.goal_members where goal_members.goal_id = tasks.goal_id and goal_members.user_id = (select auth.uid()))
  or exists (select 1 from public.goals where goals.id = tasks.goal_id and goals.is_public = true));

-- Synthetic people. A: Alice owns private goal G1 (with a task). B: Bob is a
-- member of G1, has an invitation for it and owns public goal G2. M: Mallory
-- belongs to nothing. 15 bulk profiles exceed every row cap.
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'alice@example.test'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'bob@example.test'),
  ('33333333-0000-4000-8000-000000000003', 'mallory@example.test');
insert into auth.users (id, email)
  select ('cccccccc-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid, 'bulk' || g || '@example.test'
  from generate_series(1, 15) g;
insert into public.user_profiles values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'Alice Kim', 'a.png'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'Bob 100% Lee', null),
  ('33333333-0000-4000-8000-000000000003', 'Mallory_Park', null);
insert into public.user_profiles
  select ('cccccccc-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid, 'Bulk Ann ' || g, null
  from generate_series(1, 15) g;
insert into public.goals (id, user_id, title, is_public) values
  ('9a000000-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4000-8000-000000000001', 'Alice private goal', false),
  ('9b000000-0000-4000-8000-0000000000b2', 'bbbbbbbb-0000-4000-8000-000000000002', 'Bob public goal', true);
insert into public.goal_members (goal_id, user_id, role) values
  ('9a000000-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4000-8000-000000000001', 'creator'),
  ('9a000000-0000-4000-8000-0000000000a1', 'bbbbbbbb-0000-4000-8000-000000000002', 'member'),
  ('9b000000-0000-4000-8000-0000000000b2', 'bbbbbbbb-0000-4000-8000-000000000002', 'creator');
insert into public.tasks (goal_id, user_id, title) values
  ('9a000000-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4000-8000-000000000001', 'Alice private task');
insert into public.notifications (type, goal_id, sender_id, receiver_id, invitation_status) values
  ('invitation', '9a000000-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4000-8000-000000000001',
   'bbbbbbbb-0000-4000-8000-000000000002', 'accepted');
-- 120 older notifications for Bob, to test the row cap.
insert into public.notifications (type, sender_id, receiver_id, created_at)
  select 'nudge', 'aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002',
         now() - make_interval(mins => g)
  from generate_series(1, 120) g;

create schema t;
grant usage on schema t to public;
create function t.as_user(sub text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', sub, 'role', 'authenticated', 'aal', 'aal1')::text, false);
  set role authenticated;
end $$;
create function t.as_service() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, false);
  set role service_role;
end $$;
create function t.as_no_session() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'authenticated')::text, false);
  set role authenticated;
end $$;
create function t.expect(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok - %', label;
end $$;
grant execute on all functions in schema t to public;
SQL

# Live privileges: PUBLIC revoked, signed-in users and service_role may run them.
LIVE_GRANTS=$(cat <<'SQL'
revoke all on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
SQL
)

# --- 1. Live baseline: the rollback file holds the live definitions verbatim ---
apply "$ROLLBACK"
q -c "$LIVE_GRANTS"

q -o /dev/null <<'SQL'
select t.as_user('33333333-0000-4000-8000-000000000003');
do $$ begin
  perform t.expect('BEFORE: Mallory lists every account with an empty query (18 rows, all with email)',
    (select count(*) = 18 and count(email) = 18 from public.search_users('', 1000)));
  perform t.expect('BEFORE: search_users_profile leaks too (17 rows, email searchable)',
    (select count(*) from public.search_users_profile('', 1000)) = 17
    and (select count(*) from public.search_users_profile('example.test', 1000)) = 17);
  perform t.expect('BEFORE: Mallory reads Bob''s notifications and learns Alice''s private goal id',
    exists (select 1 from public.get_enriched_notifications('bbbbbbbb-0000-4000-8000-000000000002', 1000)
            where goal_id = '9a000000-0000-4000-8000-0000000000a1'));
  perform t.expect('BEFORE: Mallory lists the members of a goal she can''t see',
    (select count(*) from public.get_goal_members('9a000000-0000-4000-8000-0000000000a1')) = 2);
  perform t.expect('BEFORE: Mallory writes a public slug onto Alice''s goal',
    public.generate_public_slug('9a000000-0000-4000-8000-0000000000a1') is not null);
  perform t.expect('BEFORE: Mallory asks whether any user created any goal',
    public.is_goal_creator('9a000000-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4000-8000-000000000001'));
end $$;
reset role;
update public.goals set public_slug = null;
SQL

# --- 2. The migration, twice (idempotent) ---
apply "$MIGRATION"
apply "$MIGRATION"

q -o /dev/null <<'SQL'
-- Mallory: every link of the chain is refused.
select t.as_user('33333333-0000-4000-8000-000000000003');
do $$ declare n int; e int; begin
  perform t.expect('search: empty, blank, 1-char and null queries return nothing',
    (select count(*) from public.search_users_profile('', 1000)) = 0
    and (select count(*) from public.search_users_profile('  b ', 1000)) = 0
    and (select count(*) from public.search_users_profile(null, 1000)) = 0
    and (select count(*) from public.search_users('', 1000)) = 0);
  perform t.expect('search: LIKE wildcards are literal',
    (select count(*) from public.search_users_profile('%%', 1000)) = 0
    and (select count(*) from public.search_users_profile('__', 1000)) = 0
    and (select count(*) from public.search_users_profile('0%', 10)) = 1
    and (select count(*) from public.search_users_profile('k_A', 10)) = 0);  -- '_' as a wildcard would match 'Bulk Ann'
  perform t.expect('search: email is never searched',
    (select count(*) from public.search_users_profile('example.test', 10)) = 0
    and (select count(*) from public.search_users('bulk1@', 10)) = 0);
  select count(*), count(email) into n, e from public.search_users_profile('bulk ann', 1000);
  perform t.expect('search: at most 10 rows and no email returned', n = 10 and e = 0);
  select count(*), count(email) into n, e from public.search_users('bulk ann', 1000);
  perform t.expect('search_users: same cap, no email', n = 10 and e = 0);
  perform t.expect('search: limit clamped to 1..10',
    (select count(*) from public.search_users_profile('bulk ann', 3)) = 3
    and (select count(*) from public.search_users_profile('bulk ann', -5)) = 1);
  perform t.expect('search: never returns the caller',
    (select count(*) from public.search_users_profile('mallory', 10)) = 0);
  perform t.expect('search: normal case-insensitive name search still works',
    (select count(*) from public.search_users_profile('ALICE', 10)) = 1);

  begin
    perform 1 from public.get_enriched_notifications('bbbbbbbb-0000-4000-8000-000000000002', 50);
    raise exception 'FAIL: reading Bob''s notifications should be refused';
  exception when insufficient_privilege then
    perform t.expect('notifications: another user''s id is refused (42501)', true);
  end;
  perform t.expect('notifications: Mallory reads her own (none)',
    (select count(*) from public.get_enriched_notifications('33333333-0000-4000-8000-000000000003', 50)) = 0);

  perform t.expect('members: a goal Mallory can''t see returns no rows',
    (select count(*) from public.get_goal_members('9a000000-0000-4000-8000-0000000000a1')) = 0);
  perform t.expect('members: a public goal''s members are listed',
    (select count(*) from public.get_goal_members('9b000000-0000-4000-8000-0000000000b2')) = 1);
  perform t.expect('members: an unknown goal returns no rows',
    (select count(*) from public.get_goal_members(gen_random_uuid())) = 0);

  begin
    perform public.generate_public_slug('9a000000-0000-4000-8000-0000000000a1');
    raise exception 'FAIL: slug on Alice''s goal should be refused';
  exception when insufficient_privilege then
    perform t.expect('slug: a non-member is refused (42501)', true);
  end;

  begin
    perform public.is_goal_creator('9a000000-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4000-8000-000000000001');
    raise exception 'FAIL: two-argument is_goal_creator should not be executable';
  exception when insufficient_privilege then
    perform t.expect('is_goal_creator(goal, user): signed-in clients can''t run it', true);
  end;
  perform t.expect('is_goal_creator(goal): the one-argument form still works',
    public.is_goal_creator('9a000000-0000-4000-8000-0000000000a1') = false);
end $$;
reset role;
do $$ begin
  perform t.expect('slug: Alice''s goal still has no slug after Mallory''s attempt',
    (select public_slug from public.goals where id = '9a000000-0000-4000-8000-0000000000a1') is null);
end $$;

-- Bob (member) and Alice (owner): normal use keeps working.
select t.as_user('bbbbbbbb-0000-4000-8000-000000000002');
do $$ declare r record; begin
  select * into r from public.get_enriched_notifications('bbbbbbbb-0000-4000-8000-000000000002', 1, null, false, true);
  perform t.expect('notifications: Bob reads his own invitation, is_member true',
    r.goal_id = '9a000000-0000-4000-8000-0000000000a1' and r.is_member and r.goal_title = 'Alice private goal'
    and r.sender_display_name = 'Alice Kim');
  perform t.expect('notifications: at most 100 rows',
    (select count(*) from public.get_enriched_notifications('bbbbbbbb-0000-4000-8000-000000000002', 1000)) = 100);
  perform t.expect('notifications: default limit unchanged (15)',
    (select count(*) from public.get_enriched_notifications('bbbbbbbb-0000-4000-8000-000000000002')) = 15);
  perform t.expect('members: a member lists the goal''s members with names',
    (select count(*) from public.get_goal_members('9a000000-0000-4000-8000-0000000000a1')
     where display_name in ('Alice Kim', 'Bob 100% Lee')) = 2);
  perform t.expect('search: Bob finds Mallory by name, without email',
    (select count(*) = 1 and count(email) = 0 from public.search_users_profile('mall', 10)));
  begin
    perform public.generate_public_slug('9a000000-0000-4000-8000-0000000000a1');
    raise exception 'FAIL: a plain member should not publish';
  exception when insufficient_privilege then
    perform t.expect('slug: a plain member is refused', true);
  end;
  perform t.expect('slug: Bob (creator) publishes his own goal',
    public.generate_public_slug('9b000000-0000-4000-8000-0000000000b2') is not null);
end $$;
reset role;
select t.as_user('aaaaaaaa-0000-4000-8000-000000000001');
do $$ declare s1 text; s2 text; begin
  s1 := public.generate_public_slug('9a000000-0000-4000-8000-0000000000a1');
  s2 := public.generate_public_slug('9a000000-0000-4000-8000-0000000000a1');
  perform t.expect('slug: the owner publishes; the slug is stable', s1 is not null and s1 = s2);
end $$;
reset role;

-- Trusted server caller and missing session.
select t.as_service();
do $$ begin
  perform t.expect('service_role: still reads a given user''s notifications',
    (select count(*) from public.get_enriched_notifications('bbbbbbbb-0000-4000-8000-000000000002', 5)) = 5);
  perform t.expect('service_role: still lists a private goal''s members',
    (select count(*) from public.get_goal_members('9a000000-0000-4000-8000-0000000000a1')) = 2);
  perform t.expect('service_role: two-argument is_goal_creator still runs',
    public.is_goal_creator('9a000000-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4000-8000-000000000001'));
end $$;
reset role;
select t.as_no_session();
do $$ begin
  begin
    perform 1 from public.get_enriched_notifications('bbbbbbbb-0000-4000-8000-000000000002', 5);
    raise exception 'FAIL: no session should be refused';
  exception when insufficient_privilege then
    perform t.expect('no session: notifications refused', true);
  end;
  perform t.expect('no session: no members, no search results',
    (select count(*) from public.get_goal_members('9b000000-0000-4000-8000-0000000000b2')) = 0
    and (select count(*) from public.search_users_profile('alice', 10)) = 0);
end $$;
reset role;

-- Signed out: none of these can be called.
do $$ begin
  perform t.expect('anon: no EXECUTE on any changed function',
    not has_function_privilege('anon', 'public.search_users(text,integer)', 'EXECUTE')
    and not has_function_privilege('anon', 'public.search_users_profile(text,integer)', 'EXECUTE')
    and not has_function_privilege('anon', 'public.get_enriched_notifications(uuid,integer,timestamptz,boolean,boolean)', 'EXECUTE')
    and not has_function_privilege('anon', 'public.get_goal_members(uuid)', 'EXECUTE')
    and not has_function_privilege('anon', 'public.generate_public_slug(uuid)', 'EXECUTE')
    and not has_function_privilege('anon', 'public.is_goal_creator(uuid,uuid)', 'EXECUTE'));
end $$;

-- KNOWN GAP, out of scope here (SEC-RPC-2): with a goal id from anywhere,
-- Mallory can still join it and read its tasks. Recorded so it isn't mistaken
-- for fixed; this check must be flipped when SEC-RPC-2 lands.
select t.as_user('33333333-0000-4000-8000-000000000003');
do $$ begin
  perform public.join_goal('9a000000-0000-4000-8000-0000000000a1', '33333333-0000-4000-8000-000000000003', 'member');
  perform t.expect('KNOWN GAP (SEC-RPC-2) still open: join_goal admits anyone with a goal id',
    (select count(*) from public.tasks where goal_id = '9a000000-0000-4000-8000-0000000000a1') = 1);
end $$;
reset role;
delete from public.goal_members where user_id = '33333333-0000-4000-8000-000000000003';
update public.goals set public_slug = null;
SQL

# --- 3. Rollback restores the live behaviour ---
apply "$ROLLBACK"
q -o /dev/null <<'SQL'
select t.as_user('33333333-0000-4000-8000-000000000003');
do $$ begin
  perform t.expect('ROLLBACK: live behaviour restored (empty search lists emails again)',
    (select count(email) from public.search_users('', 1000)) = 18);
  perform t.expect('ROLLBACK: two-argument is_goal_creator executable again',
    public.is_goal_creator('9a000000-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4000-8000-000000000001'));
end $$;
reset role;
SQL

# --- 4. Re-apply from the rolled-back state ---
apply "$MIGRATION"
q -o /dev/null <<'SQL'
select t.as_user('33333333-0000-4000-8000-000000000003');
do $$ begin
  perform t.expect('RE-APPLY: contained again',
    (select count(*) from public.search_users('', 1000)) = 0
    and (select count(*) from public.get_goal_members('9a000000-0000-4000-8000-0000000000a1')) = 0);
end $$;
reset role;
SQL
echo "cross_user_rpcs: all checks passed"
