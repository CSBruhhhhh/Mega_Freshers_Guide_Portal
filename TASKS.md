# Mega Freshers' Guide Portal — Task Board

> **How this works**: Both Antigravity and Claude Code read this file at the start of each session.
> Claim a task by putting your name next to it. Check it off when done. Add new tasks as you discover them.

---

## Milestone 1 — Scaffold + Schema + Tip CRUD

### Scaffold & Infra
- [x] Scaffold Next.js app (TypeScript, Tailwind, App Router) — **Claude Code**
- [x] Install Supabase client (`@supabase/supabase-js`) — **Claude Code**
- [x] Create `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` — **User + Claude Code**
- [x] Create Supabase project + provision DB — **User**
- [x] Run final schema SQL in Supabase SQL editor — **User**
- [x] Write `TASKS.md` / `CLAUDE.md` / `AGENTS.md` — **Antigravity**
- [x] Draft schema SQL as proposal — **Antigravity** (Claude Code's `supabase/schema.sql` was executed)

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
- [x] `npm run dev` works — **User + Claude Code**
- [x] Can read tips back from Supabase — **Verified**
- [x] Can create a tip via UI — **Verified**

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
- [x] Refactor page data fetching (cancellation + derived loading) — **Claude Code**
- [x] Verify build passes (`npm run build`) — **Antigravity**
- [x] Visual review by user — **User**

---

## Milestone 3 — AI Moderation *(in progress)*

**LLM provider: Gemini** (`gemini-2.5-flash` via REST, no SDK dependency).
Key lives in `.env.local` as `GEMINI_API_KEY` — **server-side only, never `NEXT_PUBLIC_`**.

### Backend — **Claude Code**
- [x] `src/lib/moderation.ts` — Gemini call, structured JSON output, score clamping
- [x] Duplicate + conflict detection prompt (conservative: prefers false when unsure)
- [x] Wire into `POST /api/tips` — best-effort, never blocks tip creation
- [x] Auto-write `similarity_score` / `duplicate` / `conflict` / `reason` to `moderation`
- [x] `GET /api/moderation` — queue with embedded verdicts
- [x] `PATCH /api/tips/:id` — approve / reject
- [x] `?status=` filter added to `GET /api/tips`
- [ ] Verify the real Gemini call end-to-end — **blocked on user providing `GEMINI_API_KEY`**

### Frontend — **Antigravity**
- [x] Moderator dashboard for `role === 'moderator'` (`src/components/moderation-queue.tsx`)
- [x] Similarity score gauge, ⚠️ duplicate/conflict pills, AI reason box
- [x] 1-click Approve / Reject wired to `PATCH /api/tips/:id`
- [x] "Verified Only" toggle for fresher browsing + switchable view for moderators
- [x] Build verified clean (`npm run build` code 0)

### API contract (stable — built against this)
```
GET   /api/tips?category=&status=      -> { tips: Tip[] }
POST  /api/tips                        -> 201 { tip, moderation, moderation_error? }
GET   /api/moderation?status=&flagged= -> { items: [{ tip, moderation | null }] }
PATCH /api/tips/:id  { status }        -> { tip }   200 / 400 / 404
```

---

## Milestone 5 — Campus Map *(in progress)*

### ⚠️ Accuracy problem found 2026-09-14 — read before touching map content
`src/types/map.ts` landmark text was AI-written and **contains fabrications**.
Verified example: the PRP entry said "far east wing… Architecture, Bio". The
official VIT page (vit.ac.in/about/infrastructure/prp-block) says PRP is
**between SJT and Gandhi Block**, G+7, opened Feb 2023, split PRP Block-1 /
Block-2, housing SCOPE, SAS, SENSE, SBST, CNBT, VAIAL, SELECT, CEE, 60+
classrooms. Architecture is not in it.

**Rule: do not write campus facts from model knowledge.** Either cite an
official VIT page, use OSM data, or leave it to crowdsourced tips. Entries
carry `verified?: boolean` — false renders as "UNVERIFIED STARTER NOTE", and
only a human who has been on campus may set it true.

### Real geometry — **Claude Code** ✅
- [x] Pulled VIT Vellore footprints from OpenStreetMap via Overpass
- [x] Projected to a 1000x700 SVG viewBox → `src/lib/campus-geometry.json`
- [x] 53 **named** buildings with real names + floor counts, 316 background shapes
- [x] Classified into kinds: academic / hostel / food / sport / transit / service

**Data contract** (`src/lib/campus-geometry.json`):
```
{ viewBox: "0 0 1000 700",
  features:  [{ id, name, kind, levels, osmId, points }],   // points = "x,y x,y …"
  background:[ "x,y x,y …" ] }                              // unnamed footprints
```
Render each `feature` as its own `<polygon>`; click → `onSelectRegion(feature.id)`.
**Licensing: OSM is ODbL — the map must display "© OpenStreetMap contributors".**

### Rendering — **Antigravity**
- [ ] Replace the 694x503 raster (`public/vit-campus-map.png`) with this SVG —
      the raster is why resolution looks bad at 2.2x zoom; it has no more pixels
- [ ] Per-building hover/selected states, pan + zoom on the vector
- [ ] Keep the existing category filter + legend
- [ ] Add the required OSM attribution line

### Info panel — **Claude Code**
- [x] Provenance labelling (verified vs AI starter note)
- [x] Crowdsourced tips for the selected zone surfaced in the modal
- [ ] Per-block detail sourced from official VIT pages, not model memory

---

## Milestone 4 — Polish & Deploy *(not started)*
- [ ] Responsive design refinements
- [ ] Error handling edge cases
- [ ] Deploy (Vercel / equivalent)
- [ ] README with setup instructions
