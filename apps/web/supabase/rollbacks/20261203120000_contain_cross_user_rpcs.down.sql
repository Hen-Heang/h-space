-- Rollback for migrations/20261203120000_contain_cross_user_rpcs.sql.
-- Run by hand, only if that migration has to be undone. It restores the
-- function definitions and grants exactly as read from the live project on
-- 2026-12-03 (pg_get_functiondef / routine_privileges), which REOPENS the
-- cross-user reads that migration closes. Not a migration: the Supabase CLI
-- doesn't apply files in this folder.

CREATE OR REPLACE FUNCTION public.search_users(p_query text, p_limit integer DEFAULT 10)
 RETURNS TABLE(id uuid, email text, display_name text, avatar_url text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  return query
  select u.id, u.email::text, up.display_name, up.avatar_url
  from auth.users u
  left join public.user_profiles up on up.id = u.id
  where (up.display_name ilike '%' || p_query || '%') or (u.email ilike '%' || p_query || '%')
  order by u.created_at desc limit coalesce(p_limit, 10);
end; $function$;

CREATE OR REPLACE FUNCTION public.search_users_profile(p_query text, p_limit integer DEFAULT 10)
 RETURNS TABLE(id uuid, email text, display_name text, avatar_url text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  return query
  select u.id, u.email::text, up.display_name::text, up.avatar_url::text
  from auth.users u
  left join public.user_profiles up on up.id = u.id
  where u.id <> auth.uid()
    and (coalesce(up.display_name,'') ilike '%' || p_query || '%'
      or coalesce(u.email,'') ilike '%' || p_query || '%')
  order by u.created_at desc limit coalesce(p_limit, 10);
end; $function$;

CREATE OR REPLACE FUNCTION public.get_enriched_notifications(p_user_id uuid, p_limit integer DEFAULT 15, p_before timestamp with time zone DEFAULT NULL::timestamp with time zone, p_only_unread boolean DEFAULT false, p_only_invites boolean DEFAULT false)
 RETURNS TABLE(id uuid, type text, goal_id uuid, sender_id uuid, receiver_id uuid, payload jsonb, invitation_status text, read_at timestamp with time zone, created_at timestamp with time zone, url text, sender_display_name text, sender_avatar_url text, goal_title text, goal_status text, is_member boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  return query
  select n.id, n.type, n.goal_id, n.sender_id, n.receiver_id, n.payload, n.invitation_status,
         n.read_at, n.created_at, n.url, up.display_name, up.avatar_url, g.title, g.status,
         exists(select 1 from goal_members gm where gm.goal_id = n.goal_id and gm.user_id = p_user_id)
  from notifications n
  left join user_profiles up on up.id = n.sender_id
  left join goals g on g.id = n.goal_id
  where n.receiver_id = p_user_id
    and (p_before is null or n.created_at < p_before)
    and (not p_only_unread or n.read_at is null)
    and (not p_only_invites or n.type = 'invitation')
  order by n.created_at desc limit p_limit;
end; $function$;

CREATE OR REPLACE FUNCTION public.get_goal_members(p_goal_id uuid)
 RETURNS TABLE(id uuid, goal_id uuid, user_id uuid, joined_at timestamp with time zone, role text, avatar_url text, display_name text, last_seen timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  return query
  select gm.id, gm.goal_id, gm.user_id, gm.joined_at, gm.role,
         up.avatar_url, up.display_name, gm.last_seen
  from goal_members gm
  left join user_profiles up on gm.user_id = up.id
  where gm.goal_id = p_goal_id;
end; $function$;

CREATE OR REPLACE FUNCTION public.generate_public_slug(p_goal_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_slug text;
begin
  select public_slug into v_slug from goals where id = p_goal_id;
  if v_slug is null then
    v_slug := substring(replace(encode(uuid_send(gen_random_uuid()),'base64'),'=',''),1,12);
    update goals set public_slug = v_slug where id = p_goal_id;
  end if;
  return v_slug;
end; $function$;

-- Grants as they were live: authenticated and service_role, never anon.
grant execute on function public.is_goal_creator(uuid, uuid) to authenticated, service_role;
