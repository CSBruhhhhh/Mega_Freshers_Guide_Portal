-- ============================================================
-- MIGRATION 003 — Reddit-style voting
-- Run in the Supabase SQL editor AFTER 002_media.sql. Safe to re-run.
-- ============================================================

-- Denormalised score so the feed can sort/display without an extra query
-- per tip. Kept in sync by the trigger below — never write it directly.
alter table tips add column if not exists vote_score integer not null default 0;

create table if not exists votes (
  id         uuid primary key default uuid_generate_v4(),
  tip_id     uuid not null references tips(id) on delete cascade,
  -- No real auth yet, so this is a UUID the browser generates and keeps in
  -- localStorage. It stops casual double-voting; it is NOT tamper-proof.
  voter_key  text not null,
  value      smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),

  unique (tip_id, voter_key)
);

create index if not exists idx_votes_tip on votes (tip_id);

-- Recompute the affected tip's score after any vote change.
create or replace function sync_vote_score() returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid;
begin
  -- Pick the row that actually exists for this operation. coalesce(new.., old..)
  -- does NOT work here: it evaluates both arguments, and NEW is unassigned on
  -- DELETE (OLD likewise on INSERT), which raises
  -- "record new is not assigned yet".
  if tg_op = 'DELETE' then
    target := old.tip_id;
  else
    target := new.tip_id;
  end if;

  update tips
     set vote_score = (
       select coalesce(sum(value), 0) from votes where tip_id = target
     )
   where id = target;

  return null;
end;
$$;

drop trigger if exists votes_sync on votes;
create trigger votes_sync
  after insert or update or delete on votes
  for each row execute function sync_vote_score();

-- Permissive dev policies, matching the other tables.
alter table votes enable row level security;
drop policy if exists "Allow all on votes" on votes;
create policy "Allow all on votes" on votes for all using (true) with check (true);

-- Backfill any scores that drifted before the trigger existed.
update tips t
   set vote_score = coalesce(
     (select sum(value) from votes v where v.tip_id = t.id), 0
   );
