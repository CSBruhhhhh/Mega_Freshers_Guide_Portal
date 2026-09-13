-- ============================================================
-- FINAL SCHEMA — Mega Freshers' Guide Portal (Milestone 1)
-- Author: Claude Code
-- Adopted from Antigravity's draft (docs/schema-draft.sql) —
-- it already matched the spec, so this is that draft plus
-- comments trimmed. Run this in the Supabase SQL editor.
-- ============================================================

create extension if not exists "uuid-ossp";

-- -----------------------------------------------------------
-- PROFILES — no real auth, just a role switcher
-- -----------------------------------------------------------
create table profiles (
  id         uuid primary key default uuid_generate_v4(),
  name       text not null,
  role       text not null default 'fresher'
             check (role in ('fresher', 'senior', 'moderator')),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------
-- TIPS — core content, seniors submit / freshers consume
-- -----------------------------------------------------------
create table tips (
  id            uuid primary key default uuid_generate_v4(),
  title         text not null,
  content       text not null,
  category      text not null
                check (category in (
                  'food', 'hostel', 'academics', 'clubs',
                  'transport', 'general'
                )),
  location      text,
  submitted_by  uuid references profiles(id),
  status        text not null default 'pending'
                check (status in ('pending', 'approved', 'rejected')),
  created_at    timestamptz not null default now()
);

-- -----------------------------------------------------------
-- MODERATION — one row per tip, filled in by the AI check (Milestone 3)
-- -----------------------------------------------------------
create table moderation (
  id               uuid primary key default uuid_generate_v4(),
  tip_id           uuid not null references tips(id) on delete cascade,
  similarity_score float default 0,
  duplicate        boolean not null default false,
  conflict         boolean not null default false,
  reason           text,
  created_at       timestamptz not null default now(),

  unique (tip_id)
);

-- -----------------------------------------------------------
-- INDEXES
-- -----------------------------------------------------------
create index idx_tips_category   on tips (category);
create index idx_tips_status     on tips (status);
create index idx_tips_created_at on tips (created_at desc);
create index idx_moderation_tip  on moderation (tip_id);

-- -----------------------------------------------------------
-- ROW LEVEL SECURITY — permissive for dev (no real auth yet)
-- Tighten this before anything resembling production.
-- -----------------------------------------------------------
alter table profiles   enable row level security;
alter table tips       enable row level security;
alter table moderation enable row level security;

create policy "Allow all on profiles"   on profiles   for all using (true) with check (true);
create policy "Allow all on tips"       on tips       for all using (true) with check (true);
create policy "Allow all on moderation" on moderation for all using (true) with check (true);
