-- ============================================================
-- MIGRATION 007 — Fix the signup trigger from 006
-- Run in the Supabase SQL editor AFTER 006. Safe to re-run.
--
-- Bug: 006 created a PARTIAL unique index on profiles.user_id, but
-- handle_new_user() used `on conflict (user_id)`. Postgres can only infer a
-- partial index when the statement repeats its WHERE predicate, so the insert
-- raised "no unique or exclusion constraint matching the ON CONFLICT
-- specification" and no profile was ever created.
--
-- The predicate was unnecessary to begin with: a plain unique index already
-- allows many NULLs, because NULL is never equal to NULL.
-- ============================================================

-- 1. Plain unique index instead of the partial one ---------------------
drop index if exists idx_profiles_user_id;
create unique index if not exists idx_profiles_user_id on profiles (user_id);

-- 2. Rewrite the trigger ------------------------------------------------
-- Avoids ON CONFLICT inference entirely, and cannot break signup: an
-- AFTER INSERT trigger on auth.users that raises would roll back the whole
-- signup, locking the user out of an account they just created.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from profiles where user_id = new.id) then
    insert into profiles (user_id, name, role)
    values (
      new.id,
      coalesce(
        nullif(new.raw_user_meta_data->>'full_name', ''),
        nullif(new.raw_user_meta_data->>'name', ''),
        nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
        'New user'
      ),
      'fresher'
    );
  end if;
  return new;
exception
  when others then
    -- Never block a signup because profile creation failed. The backfill
    -- below (and step 3) can repair it afterwards.
    raise warning 'handle_new_user failed for %: %', new.id, sqlerrm;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- 3. Backfill anyone who already signed up without getting a profile ----
insert into profiles (user_id, name, role)
select u.id,
       coalesce(
         nullif(u.raw_user_meta_data->>'full_name', ''),
         nullif(u.raw_user_meta_data->>'name', ''),
         nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
         'New user'
       ),
       'fresher'
  from auth.users u
 where not exists (select 1 from profiles p where p.user_id = u.id);

-- 4. Check it worked ----------------------------------------------------
-- Should list one row per signed-up account.
select p.name, p.role, u.email
  from profiles p
  join auth.users u on u.id = p.user_id;
