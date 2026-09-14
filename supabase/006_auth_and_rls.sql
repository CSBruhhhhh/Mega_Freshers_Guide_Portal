-- ============================================================
-- MIGRATION 006 — Real auth + row level security
-- Run in the Supabase SQL editor AFTER 005. Safe to re-run.
--
-- This is the migration that turns the app from "anyone can moderate" into
-- something that survives being public. Until now every policy was
-- `using (true)`, so the anon key could read, write and delete anything.
-- ============================================================

-- 1. Link profiles to auth users ---------------------------------------
alter table profiles add column if not exists user_id uuid references auth.users(id) on delete cascade;

create unique index if not exists idx_profiles_user_id
  on profiles (user_id) where user_id is not null;

-- 2. Helper functions ---------------------------------------------------
-- security definer so they can read profiles from inside a policy ON
-- profiles without recursing into that same policy.
create or replace function current_profile_id() returns uuid
language sql stable security definer set search_path = public
as $$
  select id from profiles where user_id = auth.uid() limit 1;
$$;

create or replace function is_moderator() returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from profiles
     where user_id = auth.uid() and role = 'moderator'
  );
$$;

-- 3. Create a profile automatically on signup ---------------------------
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into profiles (user_id, name, role)
  values (
    new.id,
    -- Google gives us a display name; fall back to the email local part.
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1),
      'New user'
    ),
    'fresher'
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- 4. Nobody promotes themselves ----------------------------------------
-- RLS is row-level, so a "you may update your own profile" policy would also
-- let someone set their own role to moderator. This puts the column back.
create or replace function protect_profile_role() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.role is distinct from old.role and not is_moderator() then
    new.role := old.role;
  end if;
  -- Reputation counters are trigger-maintained; never client-writable.
  new.submitted_count := old.submitted_count;
  new.approved_count  := old.approved_count;
  new.karma           := old.karma;
  new.user_id         := old.user_id;
  return new;
end;
$$;

drop trigger if exists profiles_protect_role on profiles;
create trigger profiles_protect_role
  before update on profiles
  for each row execute function protect_profile_role();

-- 5. Replace the permissive dev policies --------------------------------

-- PROFILES: names and reputation are shown next to tips, so readable by all.
drop policy if exists "Allow all on profiles" on profiles;
drop policy if exists "profiles readable"      on profiles;
drop policy if exists "profiles update own"    on profiles;

create policy "profiles readable"
  on profiles for select using (true);

create policy "profiles update own"
  on profiles for update
  using (user_id = auth.uid() or is_moderator())
  with check (user_id = auth.uid() or is_moderator());

-- TIPS
drop policy if exists "Allow all on tips"     on tips;
drop policy if exists "tips readable"         on tips;
drop policy if exists "tips insert own"       on tips;
drop policy if exists "tips moderate"         on tips;

-- Freshers see approved tips. Authors also see their own while pending or
-- after a rejection, so they can read the moderator's reason.
create policy "tips readable"
  on tips for select
  using (
    status = 'approved'
    or is_moderator()
    or submitted_by = current_profile_id()
  );

-- Must be signed in, and can only post as yourself.
create policy "tips insert own"
  on tips for insert to authenticated
  with check (submitted_by = current_profile_id());

-- Only moderators change status / write takedown reasons.
create policy "tips moderate"
  on tips for update to authenticated
  using (is_moderator())
  with check (is_moderator());

-- VOTES: readable so scores can be shown; you may only cast your own.
drop policy if exists "Allow all on votes" on votes;
drop policy if exists "votes readable"     on votes;
drop policy if exists "votes own"          on votes;

create policy "votes readable" on votes for select using (true);

create policy "votes own"
  on votes for all to authenticated
  using (voter_key = auth.uid()::text)
  with check (voter_key = auth.uid()::text);

-- MODERATION: AI verdicts are internal. Moderators, plus the tip's author.
drop policy if exists "Allow all on moderation" on moderation;
drop policy if exists "moderation readable"     on moderation;
drop policy if exists "moderation insert"       on moderation;

create policy "moderation readable"
  on moderation for select
  using (
    is_moderator()
    or exists (
      select 1 from tips t
       where t.id = moderation.tip_id
         and t.submitted_by = current_profile_id()
    )
  );

create policy "moderation insert"
  on moderation for insert to authenticated with check (true);

-- REPLIES (groundwork table from 004)
drop policy if exists "Allow all on replies" on replies;
drop policy if exists "replies readable"     on replies;
drop policy if exists "replies insert own"   on replies;
drop policy if exists "replies moderate"     on replies;

create policy "replies readable"
  on replies for select
  using (status = 'approved' or is_moderator() or author_key = auth.uid()::text);

create policy "replies insert own"
  on replies for insert to authenticated
  with check (author_key = auth.uid()::text);

create policy "replies moderate"
  on replies for update to authenticated
  using (is_moderator()) with check (is_moderator());

-- STORAGE: signed-in users upload; everyone reads.
drop policy if exists "tip media open upload" on storage.objects;
drop policy if exists "tip media auth upload" on storage.objects;

create policy "tip media auth upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'tip-media');

-- ============================================================
-- BOOTSTRAP: there are no moderators until you make one.
-- Sign in with Google first so a profile exists, then run:
--
--   update profiles set role = 'moderator'
--    where user_id = (select id from auth.users where email = 'you@example.com');
--
-- Do this from the SQL editor, which bypasses RLS. Afterwards moderators can
-- promote others through the app.
-- ============================================================
