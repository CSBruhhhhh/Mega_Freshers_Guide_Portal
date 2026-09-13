# Mega Freshers' Guide Portal — Task Board

> **How this works**: Both Antigravity and Claude Code read this file at the start of each session.
> Claim a task by putting your name next to it. Check it off when done. Add new tasks as you discover them.

---

## Milestone 1 — Scaffold + Schema + Tip CRUD

### Scaffold & Infra
- [x] Scaffold Next.js app (TypeScript, Tailwind, App Router) — **Claude Code**
- [x] Install Supabase client (`@supabase/supabase-js`) — **Claude Code**
- [ ] Create `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` — **User** (pending creds)
- [ ] Create Supabase project + provision DB — **User**
- [ ] Run final schema SQL in Supabase SQL editor — **User**
- [x] Write `TASKS.md` / `CLAUDE.md` / `AGENTS.md` — **Antigravity**
- [x] Draft schema SQL as proposal — **Antigravity** (Claude Code's `supabase/schema.sql` is source of truth)

### Schema
- [x] Finalize `tips` table — **Claude Code**
- [x] Finalize `profiles` table — **Claude Code**
- [x] Finalize `moderation` table — **Claude Code**
- [x] TypeScript types in `src/types/database.ts` — **Claude Code**

### Tip CRUD
- [x] Supabase client util (`src/lib/supabase.ts`) — **Claude Code**
- [x] Create tip (POST /api/tips) — **Claude Code**
- [x] Read tips (GET /api/tips, with ?category filter) — **Claude Code**
- [x] Minimal test page to verify CRUD works — **Claude Code** (replaced by Milestone 2 UI)

### Verify
- [ ] `npm run dev` works — **User**
- [ ] Can create a tip via UI — **User** (needs Supabase first)
- [ ] Can read tips back from Supabase — **User**

---

## Milestone 2 — UI (black + amber aesthetic)
- [x] Global CSS theme (black + amber, custom vars) — **Antigravity**
- [x] Shared utils (`src/lib/utils.ts` — emoji map, relative time, status styles) — **Antigravity**
- [x] Header component (sticky, backdrop blur, brand) — **Antigravity**
- [x] Role switcher component (fresher/senior/moderator toggle) — **Antigravity**
- [x] Category filter bar (pill buttons per category) — **Antigravity**
- [x] Tip card component (emoji, metadata badges, monospace) — **Antigravity**
- [x] Tip submission form (labeled inputs, error/success states) — **Antigravity**
- [x] Tip feed (loading/error/empty states, card list) — **Antigravity**
- [x] Main page composition (replaces Milestone 1 test page) — **Antigravity**
- [x] Layout update (dark mode class, theme colors) — **Antigravity**
- [ ] Verify build passes (`npm run build`) — **Pending**
- [ ] Visual review by user — **User**

## Milestone 3 — AI Moderation *(not started)*
- [ ] LLM-based duplicate detection on tip submit
- [ ] Conflict detection (contradicting tips)
- [ ] Moderation queue for flagged tips
- [ ] Auto-set similarity_score, duplicate, conflict fields

## Milestone 4 — Polish & Deploy *(not started)*
- [ ] Responsive design refinements
- [ ] Error handling edge cases
- [ ] Deploy (Vercel / equivalent)
- [ ] README with setup instructions
