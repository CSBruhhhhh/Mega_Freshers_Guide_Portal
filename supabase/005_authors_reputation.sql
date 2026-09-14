-- ============================================================
-- MIGRATION 005 — Authors and reputation
-- Run in the Supabase SQL editor AFTER 004. Safe to re-run.
-- ============================================================

-- 1. Link a browser to a profile ---------------------------------------
-- Same pattern as votes.voter_key: a UUID the browser generates and keeps in
-- localStorage. Not tamper-proof, and deliberately so until there's real auth —
-- reputation here is a social signal, not a security boundary.
alter table profiles add column if not exists author_key text;

create unique index if not exists idx_profiles_author_key
  on profiles (author_key) where author_key is not null;

-- 2. Denormalised reputation counters ----------------------------------
-- Kept in sync by the trigger below; never write these directly.
alter table profiles add column if not exists submitted_count integer not null default 0;
alter table profiles add column if not exists approved_count  integer not null default 0;
alter table profiles add column if not exists karma           integer not null default 0;

-- 3. Recompute a profile's reputation ----------------------------------
create or replace function sync_profile_reputation() returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid;
begin
  -- A tip can move between authors in theory, so refresh whichever side of
  -- the change actually names a profile.
  if tg_op = 'DELETE' then
    target := old.submitted_by;
  else
    target := new.submitted_by;
  end if;

  if target is null then
    return null;
  end if;

  update profiles p
     set submitted_count = (
           select count(*) from tips t where t.submitted_by = p.id
         ),
         approved_count = (
           select count(*) from tips t
            where t.submitted_by = p.id and t.status = 'approved'
         ),
         -- Karma counts votes only on tips that survived moderation, so a
         -- rejected tip can't farm reputation.
         karma = (
           select coalesce(sum(t.vote_score), 0) from tips t
            where t.submitted_by = p.id and t.status = 'approved'
         )
   where p.id = target;

  return null;
end;
$$;

drop trigger if exists tips_sync_reputation on tips;
create trigger tips_sync_reputation
  after insert or update or delete on tips
  for each row execute function sync_profile_reputation();

-- Votes change karma too, so a vote has to refresh the tip's author.
create or replace function sync_author_karma_from_vote() returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_tip uuid;
  target_profile uuid;
begin
  if tg_op = 'DELETE' then
    target_tip := old.tip_id;
  else
    target_tip := new.tip_id;
  end if;

  select submitted_by into target_profile from tips where id = target_tip;
  if target_profile is null then
    return null;
  end if;

  update profiles p
     set karma = (
           select coalesce(sum(t.vote_score), 0) from tips t
            where t.submitted_by = p.id and t.status = 'approved'
         )
   where p.id = target_profile;

  return null;
end;
$$;

drop trigger if exists votes_sync_author_karma on votes;
create trigger votes_sync_author_karma
  after insert or update or delete on votes
  for each row execute function sync_author_karma_from_vote();

-- 4. Backfill existing profiles ----------------------------------------
update profiles p
   set submitted_count = (select count(*) from tips t where t.submitted_by = p.id),
       approved_count  = (select count(*) from tips t
                           where t.submitted_by = p.id and t.status = 'approved'),
       karma           = (select coalesce(sum(t.vote_score), 0) from tips t
                           where t.submitted_by = p.id and t.status = 'approved');
