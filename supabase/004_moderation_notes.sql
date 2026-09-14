-- ============================================================
-- MIGRATION 004 — Moderator reasons, takedowns, and reply groundwork
-- Run in the Supabase SQL editor AFTER 003_votes.sql. Safe to re-run.
-- ============================================================

-- 1. Why a tip was rejected or taken down -----------------------------
-- Freshers (and the original poster) deserve to know the reason, not just
-- see their tip vanish.
alter table tips add column if not exists moderator_note text;
alter table tips add column if not exists moderated_at   timestamptz;

-- 2. New 'removed' status --------------------------------------------
-- Distinct from 'rejected': rejected means it never went live, removed means
-- it WAS live and later turned out to be wrong or went stale. Keeping them
-- separate means you can audit what was published and later retracted.
alter table tips drop constraint if exists tips_status_check;
alter table tips
  add constraint tips_status_check
  check (status in ('pending', 'approved', 'rejected', 'removed'));

-- 3. Replies — groundwork only, nothing in the UI uses this yet -------
-- Created now so the shape is settled before there's data to migrate.
-- parent_id allows threading; null means a top-level reply to the tip.
create table if not exists replies (
  id         uuid primary key default uuid_generate_v4(),
  tip_id     uuid not null references tips(id) on delete cascade,
  parent_id  uuid references replies(id) on delete cascade,
  content    text not null,
  -- Same browser-generated key the votes table uses, until there's real auth.
  author_key text,
  author_name text,
  status     text not null default 'pending'
             check (status in ('pending', 'approved', 'rejected', 'removed')),
  moderator_note text,
  vote_score integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_replies_tip    on replies (tip_id);
create index if not exists idx_replies_parent on replies (parent_id);
create index if not exists idx_replies_status on replies (status);

alter table replies enable row level security;
drop policy if exists "Allow all on replies" on replies;
create policy "Allow all on replies" on replies for all using (true) with check (true);

-- 4. Backfill ---------------------------------------------------------
-- Anything already approved/rejected predates this migration, so stamp a
-- moderated_at rather than leaving it null and ambiguous.
update tips
   set moderated_at = coalesce(moderated_at, created_at)
 where status in ('approved', 'rejected');
