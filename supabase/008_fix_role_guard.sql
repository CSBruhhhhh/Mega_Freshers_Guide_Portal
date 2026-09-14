-- ============================================================
-- MIGRATION 008 — Fix the profile guard trigger from 006
-- Run in the Supabase SQL editor AFTER 007. Safe to re-run.
--
-- Two bugs in 006's protect_profile_role(), both from the same cause: the
-- trigger couldn't tell an API caller apart from internal database work.
--
--  1. Bootstrapping a moderator was impossible. The SQL editor bypasses RLS
--     *policies* but NOT triggers, and there auth.uid() is NULL, so
--     is_moderator() returned false and the role change was silently reverted.
--
--  2. Worse: it broke reputation. sync_profile_reputation() maintains the
--     counters with `update profiles set approved_count = ...`, which fires
--     this BEFORE UPDATE trigger, which then restored the OLD values. So
--     approvals and karma stopped moving after 006.
--
-- Fix: only guard updates that came from a signed-in API caller. Internal
-- triggers, the SQL editor and the service role have no auth.uid() and are
-- trusted by definition — they already have direct database access.
-- ============================================================

create or replace function protect_profile_role() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null then
    -- Nobody promotes themselves through the API.
    if new.role is distinct from old.role and not is_moderator() then
      new.role := old.role;
    end if;

    -- Reputation is trigger-maintained and never client-writable.
    new.submitted_count := old.submitted_count;
    new.approved_count  := old.approved_count;
    new.karma           := old.karma;
    new.user_id         := old.user_id;
  end if;

  return new;
end;
$$;

-- Repair counters that drifted while the guard was clobbering them.
update profiles p
   set submitted_count = (select count(*) from tips t where t.submitted_by = p.id),
       approved_count  = (select count(*) from tips t
                           where t.submitted_by = p.id and t.status = 'approved'),
       karma           = (select coalesce(sum(t.vote_score), 0) from tips t
                           where t.submitted_by = p.id and t.status = 'approved');

-- ============================================================
-- BOOTSTRAP THE FIRST MODERATOR (edit the email, then run):
--
--   update profiles set role = 'moderator'
--    where user_id = (select id from auth.users where email = 'you@example.com');
--
-- After that, moderators can promote others through the API, because
-- is_moderator() will be true for them.
-- ============================================================
