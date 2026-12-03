-- SEC-RPC-1: contain cross-user reads through Orbit's SECURITY DEFINER RPCs.
-- PROPOSED - needs the owner's approval (and Orbit's, the project is shared)
-- before it is applied to the live Supabase project. NOT APPLIED anywhere
-- live. Tested only on a throwaway local cluster:
-- supabase/tests/cross_user_rpcs.test.sh. Rollback:
-- supabase/rollbacks/20261203120000_contain_cross_user_rpcs.down.sql.
--
-- Live state read 2026-12-03 (catalog only): these functions run as their
-- owner, so RLS doesn't apply inside them, and they trusted the caller:
--
--   search_users / search_users_profile  any query (even '') returned id and
--     email for every matching account, caller-chosen limit.
--   get_enriched_notifications(p_user_id) returned p_user_id's notifications
--     (goal ids, titles, payloads) to whoever asked.
--   get_goal_members(p_goal_id)          any goal's members, no check.
--   generate_public_slug(p_goal_id)      wrote public_slug on any goal.
--   is_goal_creator(p_goal_id, p_user_id) answered for any user.
--
-- Together with open sign-up they let any account list every user id and
-- email, read anyone's notifications to learn their goal ids, and list those
-- goals' members. Each function keeps its name, arguments and result columns,
-- so no caller or generated type changes; only who gets an answer changes.
--
-- Out of scope (SEC-RPC-2, needs a join-flow change in H-Space and Orbit):
-- join_goal adds the caller to ANY goal without a share code or invitation,
-- the goal_members INSERT policy allows the same directly, and
-- toggle_goal_public lets any member publish a goal.
--
-- service_role (no auth.uid(), full privileges anyway) keeps its current
-- behaviour where a function takes a user id, so a trusted server caller
-- can't break.

-- 1. User search: no email, display names only, bounded, never the caller.
create or replace function public.search_users_profile(p_query text, p_limit integer default 10)
returns table(id uuid, email text, display_name text, avatar_url text)
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_caller uuid := auth.uid();
  v_query  text := btrim(coalesce(p_query, ''));
  v_limit  integer := least(greatest(coalesce(p_limit, 10), 1), 10);
begin
  if v_caller is null or char_length(v_query) < 2 then
    return;
  end if;

  return query
  select up.id, null::text, up.display_name::text, up.avatar_url::text
  from public.user_profiles up
  where up.id <> v_caller
    and up.display_name ilike
        '%' || replace(replace(replace(v_query, '\', '\\'), '%', '\%'), '_', '\_') || '%'
  order by up.display_name, up.id
  limit v_limit;
end;
$function$;

create or replace function public.search_users(p_query text, p_limit integer default 10)
returns table(id uuid, email text, display_name text, avatar_url text)
language sql
stable
security definer
set search_path to ''
as $function$
  select * from public.search_users_profile(p_query, p_limit);
$function$;

-- 2. Notifications: only the caller's own. A different p_user_id is refused
--    (42501) rather than silently swapped, so a caller bug is visible.
create or replace function public.get_enriched_notifications(
  p_user_id uuid,
  p_limit integer default 15,
  p_before timestamp with time zone default null::timestamp with time zone,
  p_only_unread boolean default false,
  p_only_invites boolean default false)
returns table(id uuid, type text, goal_id uuid, sender_id uuid, receiver_id uuid, payload jsonb,
              invitation_status text, read_at timestamp with time zone, created_at timestamp with time zone,
              url text, sender_display_name text, sender_avatar_url text, goal_title text,
              goal_status text, is_member boolean)
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_caller uuid := auth.uid();
  v_user   uuid;
  v_limit  integer := least(greatest(coalesce(p_limit, 15), 1), 100);
begin
  if v_caller is not null then
    if p_user_id is distinct from v_caller then
      raise exception 'notifications are only readable by their receiver' using errcode = '42501';
    end if;
    v_user := v_caller;
  elsif coalesce(auth.jwt() ->> 'role', '') = 'service_role' then
    v_user := p_user_id;
  else
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  return query
  select n.id, n.type, n.goal_id, n.sender_id, n.receiver_id, n.payload, n.invitation_status,
         n.read_at, n.created_at, n.url, up.display_name, up.avatar_url, g.title, g.status,
         exists(select 1 from public.goal_members gm where gm.goal_id = n.goal_id and gm.user_id = v_user)
  from public.notifications n
  left join public.user_profiles up on up.id = n.sender_id
  left join public.goals g on g.id = n.goal_id
  where n.receiver_id = v_user
    and (p_before is null or n.created_at < p_before)
    and (not p_only_unread or n.read_at is null)
    and (not p_only_invites or n.type = 'invitation')
  order by n.created_at desc
  limit v_limit;
end;
$function$;

-- 3. Goal members: only for someone who can already see the goal (owner,
--    member, or the goal is public - the same rule as the goals SELECT
--    policy). Anyone else gets no rows, like a goal that doesn't exist.
create or replace function public.get_goal_members(p_goal_id uuid)
returns table(id uuid, goal_id uuid, user_id uuid, joined_at timestamp with time zone, role text,
              avatar_url text, display_name text, last_seen timestamp with time zone)
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_caller uuid := auth.uid();
begin
  if v_caller is null and coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    return;
  end if;

  if v_caller is not null and not exists (
       select 1 from public.goals g
       where g.id = p_goal_id
         and (g.is_public
              or g.user_id = v_caller
              or exists (select 1 from public.goal_members m
                         where m.goal_id = g.id and m.user_id = v_caller))) then
    return;
  end if;

  return query
  select gm.id, gm.goal_id, gm.user_id, gm.joined_at, gm.role,
         up.avatar_url, up.display_name, gm.last_seen
  from public.goal_members gm
  left join public.user_profiles up on gm.user_id = up.id
  where gm.goal_id = p_goal_id;
end;
$function$;

-- 4. Public slug: only the goal's owner or a creator member may create one.
create or replace function public.generate_public_slug(p_goal_id uuid)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_caller uuid := auth.uid();
  v_slug   text;
begin
  if v_caller is null then
    if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
      raise exception 'not authenticated' using errcode = '42501';
    end if;
  elsif not exists (
       select 1 from public.goals g
       where g.id = p_goal_id
         and (g.user_id = v_caller
              or exists (select 1 from public.goal_members m
                         where m.goal_id = g.id and m.user_id = v_caller and m.role = 'creator'))) then
    raise exception 'only the goal creator can publish a goal' using errcode = '42501';
  end if;

  select public_slug into v_slug from public.goals where id = p_goal_id;
  if v_slug is null then
    v_slug := substring(replace(encode(uuid_send(gen_random_uuid()), 'base64'), '=', ''), 1, 12);
    update public.goals set public_slug = v_slug where id = p_goal_id;
  end if;
  return v_slug;
end;
$function$;

-- 5. Privileges. Signed-out callers run none of these. The two-argument
--    is_goal_creator answers for an arbitrary user, has no client caller and
--    no database dependent, so signed-in clients lose it; the one-argument
--    form (used by the goal_members DELETE policy) is untouched.
revoke all on function public.search_users_profile(text, integer) from public, anon;
revoke all on function public.search_users(text, integer) from public, anon;
revoke all on function public.get_enriched_notifications(uuid, integer, timestamp with time zone, boolean, boolean) from public, anon;
revoke all on function public.get_goal_members(uuid) from public, anon;
revoke all on function public.generate_public_slug(uuid) from public, anon;
revoke all on function public.is_goal_creator(uuid, uuid) from public, anon, authenticated;

grant execute on function public.search_users_profile(text, integer) to authenticated, service_role;
grant execute on function public.search_users(text, integer) to authenticated, service_role;
grant execute on function public.get_enriched_notifications(uuid, integer, timestamp with time zone, boolean, boolean) to authenticated, service_role;
grant execute on function public.get_goal_members(uuid) to authenticated, service_role;
grant execute on function public.generate_public_slug(uuid) to authenticated, service_role;
grant execute on function public.is_goal_creator(uuid, uuid) to service_role;
