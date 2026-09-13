-- ============================================================
-- DRAFT SCHEMA — Mega Freshers' Guide Portal
-- Author: Antigravity (proposal only)
-- Source of truth: Claude Code's final SQL that runs in Supabase
-- If there are differences, defer to whichever version the user
-- actually executes in the Supabase SQL editor.
-- ============================================================

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- -----------------------------------------------------------
-- PROFILES
-- No real auth — just a role switcher backed by this table
-- -----------------------------------------------------------
create table profiles (
  id         uuid primary key default uuid_generate_v4(),
  name       text not null,
  role       text not null default 'fresher'
             check (role in ('fresher', 'senior', 'moderator')),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------
-- TIPS
-- Core content table — seniors submit, freshers consume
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
  location      text,                          -- optional free-text
  submitted_by  uuid references profiles(id),
  status        text not null default 'pending'
                check (status in ('pending', 'approved', 'rejected')),
  created_at    timestamptz not null default now()
);

-- -----------------------------------------------------------
-- MODERATION
-- One row per tip — AI fills similarity_score, duplicate, conflict
-- -----------------------------------------------------------
create table moderation (
  id               uuid primary key default uuid_generate_v4(),
  tip_id           uuid not null references tips(id) on delete cascade,
  similarity_score float default 0,
  duplicate        boolean not null default false,
  conflict         boolean not null default false,
  reason           text,                       -- LLM explanation
  created_at       timestamptz not null default now(),
  
  unique (tip_id)                              -- one moderation row per tip
);

-- -----------------------------------------------------------
-- INDEXES for common queries
-- -----------------------------------------------------------
create index idx_tips_category   on tips (category);
create index idx_tips_status     on tips (status);
create index idx_tips_created_at on tips (created_at desc);
create index idx_moderation_tip  on moderation (tip_id);

-- -----------------------------------------------------------
-- ROW LEVEL SECURITY (basic — refine later)
-- For now, allow all operations since there's no real auth
-- -----------------------------------------------------------
alter table profiles   enable row level security;
alter table tips       enable row level security;
alter table moderation enable row level security;

-- Permissive policies (open for anon access in dev)
create policy "Allow all on profiles"   on profiles   for all using (true) with check (true);
create policy "Allow all on tips"       on tips       for all using (true) with check (true);
create policy "Allow all on moderation" on moderation for all using (true) with check (true);
