# Project Conventions — Mega Freshers' Guide Portal

> Claude Code reads this file automatically at session start.
> Antigravity reads AGENTS.md (identical content). Keep both in sync.

## Project Overview
A crowdsourced platform where VIT seniors submit informal campus tips that official docs skip. Freshers consume tips; moderators review AI-flagged duplicates/conflicts.

## Stack
- **Frontend**: Next.js 16 (App Router, TypeScript, Tailwind CSS, `src/` dir, `@/*` → `./src/*`)
- **Database**: Supabase (PostgreSQL)
- **AI Moderation**: LLM API call (provider TBD — likely Gemini or Claude)
- **Aesthetic**: **Black + purple + blue + red** (amber is RETIRED as of 2026-09-14 — user
  changed the palette; do not reintroduce amber anywhere). Dense, information-rich,
  monospace metadata, animation- and interaction-heavy. Visual reference: the VIT fest
  sites `devjams.dscvit.com` and `gravitas.vit.ac.in` — kinetic background marquee,
  glass panels with bevel highlights, chamfered "cyber" buttons, HUD corner brackets,
  staggered entry animations, glow-on-hover.
  Palette tokens live in `src/app/globals.css`; use `purple`/`blue`/`red` utilities.

## Coordination Rules
1. **TASKS.md is the shared task board.** Read it before starting work. Claim tasks, check them off, add new ones.
2. **Git commits are status updates.** Write descriptive commit messages so the other tool (and the user) can see what changed.
3. **Don't touch the other tool's lanes without flagging it.** If you need to modify something owned by the other, add a note in TASKS.md first.
4. **Schema source of truth**: Whichever SQL actually runs in the Supabase dashboard is canonical. If you wrote it, great. If the other tool's version ran, defer to it.

## Ownership Lanes
> **Updated 2026-09-14** — the user moved the frontend lane to Claude Code for the
> palette/animation overhaul. Antigravity: do not restyle components right now, you'll
> collide. Check `git log` and this table before claiming UI work.

| Lane | Owner |
|------|-------|
| Next.js scaffold, Supabase client, CRUD | Claude Code |
| Backend / AI moderation pipeline | Claude Code |
| **Frontend + design system (overhaul in progress)** | **Claude Code** |
| Docs, task board, coordination files | Antigravity |
| Google API integrations | Antigravity |

## Code Style
- TypeScript strict mode
- Functional components only (no class components)
- Use `async/await`, never raw `.then()` chains
- Tailwind for styling — no CSS modules unless necessary
- File naming: `kebab-case` for files, `PascalCase` for components
- Supabase client: single shared instance from `src/lib/supabase.ts`
- Supabase anon key is meant to be public (RLS enforces access) so it's fine as `NEXT_PUBLIC_`; a service-role key, if one is ever needed server-side, must NOT get that prefix

## File Structure (actual)
```
mega-freshers-guide-portal/
├── src/
│   ├── app/              # Next.js App Router pages
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── api/tips/route.ts   # Tip CRUD (GET/POST)
│   ├── components/       # Reusable UI components (Milestone 2+)
│   ├── lib/
│   │   └── supabase.ts   # Supabase client singleton
│   └── types/
│       └── database.ts   # TypeScript types matching DB schema
├── supabase/
│   └── schema.sql        # Final schema — run this in the Supabase SQL editor
├── docs/
│   └── schema-draft.sql  # Antigravity's original proposal (superseded, kept for history)
├── TASKS.md
├── CLAUDE.md
├── AGENTS.md
├── .env.local.example    # Template — copy to .env.local and fill in real values
└── .env.local            # Real Supabase credentials (gitignored, never commit)
```

## Don't
- Don't commit `.env.local` or any secrets
- Don't install packages without noting it in TASKS.md
- Don't change the schema without updating `types/database.ts` to match
- Don't build full UI in Milestone 1 — bare minimum test page only
