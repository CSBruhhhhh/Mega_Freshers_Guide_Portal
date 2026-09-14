-- ============================================================
-- MIGRATION 002 — Reddit-style photo/video attachments
-- Run this in the Supabase SQL editor AFTER schema.sql.
-- Safe to re-run.
-- ============================================================

-- 1. Columns on tips ------------------------------------------------
alter table tips add column if not exists media_url  text;
alter table tips add column if not exists media_type text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'tips_media_type_check'
  ) then
    alter table tips
      add constraint tips_media_type_check
      check (media_type is null or media_type in ('image', 'video'));
  end if;
end;
$$;

-- 2. Storage bucket for the uploaded files ---------------------------
insert into storage.buckets (id, name, public)
values ('tip-media', 'tip-media', true)
on conflict (id) do nothing;

-- 3. Storage policies ------------------------------------------------
-- Public read: media is displayed to every fresher, signed-out included.
drop policy if exists "tip media public read" on storage.objects;
create policy "tip media public read"
  on storage.objects for select
  using (bucket_id = 'tip-media');

-- Open upload, matching the permissive dev policies on the other tables.
-- NOTE: tighten this before production — right now anyone with the anon key
-- can upload to this bucket. Real auth + a per-user path prefix is the fix.
drop policy if exists "tip media open upload" on storage.objects;
create policy "tip media open upload"
  on storage.objects for insert
  with check (bucket_id = 'tip-media');
