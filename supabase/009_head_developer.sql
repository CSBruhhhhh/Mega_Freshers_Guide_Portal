-- ============================================================
-- MIGRATION 009 — head_developer role
-- Run in the Supabase SQL editor AFTER 008. Safe to re-run.
--
-- Adds a role above moderator that can grant and revoke moderator status from
-- inside the app, so promoting someone no longer requires SQL editor access.
--
-- Hierarchy:  fresher / senior  <  moderator  <  head_developer
-- A head developer inherits every moderator power (is_moderator() returns true
-- for them) rather than needing every policy duplicated.
-- ============================================================

-- 1. Allow the new role -------------------------------------------------
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles
  add constraint profiles_role_check
  check (role in ('fresher', 'senior', 'moderator', 'head_developer'));

-- 2. Helpers -------------------------------------------------------------
create or replace function is_head_developer() returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from profiles
     where user_id = auth.uid() and role = 'head_developer'
  );
$$;

-- Head developers are moderators too, so existing policies keep working.
create or replace function is_moderator() returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from profiles
     where user_id = auth.uid()
       and role in ('moderator', 'head_developer')
  );
$$;

-- 3. Only head developers may change roles -------------------------------
-- Previously any moderator could, which would have let a moderator promote
-- themselves sideways or demote the person who appointed them.
create or replace function protect_profile_role() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null then
    if new.role is distinct from old.role and not is_head_developer() then
      new.role := old.role;
    end if;

    new.submitted_count := old.submitted_count;
    new.approved_count  := old.approved_count;
    new.karma           := old.karma;
    new.user_id         := old.user_id;
  end if;

  return new;
end;
$$;

-- 4. Grant/revoke by email ----------------------------------------------
-- The app can't query auth.users directly (it lives in a protected schema),
-- so this security definer function is the single controlled doorway. It
-- re-checks the caller's own role INSIDE the function — a security definer
-- routine runs with the owner's rights, so an unguarded one would be a
-- privilege-escalation hole open to anybody who could call it.
create or replace function set_user_role(target_email text, new_role text)
returns table (email text, name text, role text)
language plpgsql security definer set search_path = public
as $$
declare
  target_user uuid;
begin
  if not is_head_developer() then
    raise exception 'Only a head developer can change roles';
  end if;

  if new_role not in ('fresher', 'senior', 'moderator', 'head_developer') then
    raise exception 'Unknown role: %', new_role;
  end if;

  select u.id into target_user
    from auth.users u
   where lower(u.email) = lower(trim(target_email))
   limit 1;

  if target_user is null then
    raise exception 'No account found for %. They must sign in once first.', target_email;
  end if;

  -- Don't let the last head developer strip their own access and lock
  -- everyone out of role management.
  if new_role <> 'head_developer'
     and target_user = auth.uid()
     and (select count(*) from profiles where role = 'head_developer') <= 1 then
    raise exception 'You are the only head developer; promote someone else first';
  end if;

  update profiles p set role = new_role where p.user_id = target_user;

  return query
    select u.email::text, p.name::text, p.role::text
      from profiles p join auth.users u on u.id = p.user_id
     where p.user_id = target_user;
end;
$$;

revoke all on function set_user_role(text, text) from public, anon;
grant execute on function set_user_role(text, text) to authenticated;

-- 5. Let head developers list accounts for the admin panel ---------------
create or replace function list_accounts()
returns table (email text, name text, role text, approved_count int, karma int)
language plpgsql security definer set search_path = public
as $$
begin
  if not is_head_developer() then
    raise exception 'Only a head developer can list accounts';
  end if;

  return query
    select u.email::text, p.name::text, p.role::text,
           p.approved_count, p.karma
      from profiles p join auth.users u on u.id = p.user_id
     order by p.role, p.name;
end;
$$;

revoke all on function list_accounts() from public, anon;
grant execute on function list_accounts() to authenticated;

-- ============================================================
-- BOOTSTRAP THE FIRST HEAD DEVELOPER (edit the email, then run):
--
--   update profiles set role = 'head_developer'
--    where user_id = (select id from auth.users
--                      where email = 'chaitanya19hk108@gmail.com');
--
-- From then on, promotions happen in the app instead of here.
-- ============================================================
