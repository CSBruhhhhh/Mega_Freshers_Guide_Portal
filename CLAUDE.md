# Mega Freshers' Guide Portal

Read this first. It is the current state of the project as of **15 Sep 2026**.
`HANDOFF.md` has the fuller story, the gotchas, and what is still outstanding.

## What this is

A crowdsourced platform where VIT seniors post informal campus tips that
official docs skip. Submitted tips are screened by an LLM for duplicates and
contradictions, then approved or rejected by a human moderator.

**It is a proof of concept built for DevJams, not a product with real users.**
That framing matters: don't over-engineer for scale, and don't assume there is
a support burden. The OAuth app is deliberately left in Google's *Testing* mode
(100-user whitelist) rather than published.

**Live:** https://mega-freshers-guide-portal.vercel.app
**Repo:** https://github.com/CSBruhhhhh/Mega_Freshers_Guide_Portal (private, branch `main`)

## Stack

- Next.js 16 (App Router, TypeScript, Tailwind v4, `src/` dir, `@/*` → `./src/*`)
- Supabase — Postgres + Auth (Google OAuth) + Storage
- Google Gemini (`gemini-3.6-flash`) for moderation AND the guide chat, called
  over REST through `src/lib/gemini.ts` (no SDK; one retry on 503/429)
- Framer Motion for the shared-layout morphs
- Leaflet is NOT used any more — it was removed when the map became a static SVG

## Working on the app

```bash
npm run dev      # http://localhost:3000 — dies when the terminal closes
npm run lint     # ALWAYS run this; `next build` does NOT run ESLint
npm run build    # type-check + build
```

**`next build` passing does not mean lint passes.** Both are required before
saying something is done.

## Non-obvious rules, learned the hard way

1. **Verify the end state, never the return value.** A Postgres `UPDATE` that
   matches zero rows returns success. A PostgREST `PATCH` blocked by RLS
   returns `204`. Use `Prefer: return=representation` or a follow-up `SELECT`.
2. **Never use `requestAnimationFrame` to bootstrap state.** It does not fire in
   hidden tabs, which once left the whole app stuck on "Loading…". Use
   `setTimeout(fn, 0)`. rAF is only for real animation loops.
3. **The SQL editor bypasses RLS policies but NOT triggers.** This made
   bootstrapping the first moderator impossible until `protect_profile_role()`
   learned to skip its guard when `auth.uid()` is null.
4. **`security definer` functions must re-check the caller inside.** They run
   with the owner's rights; an unguarded one is privilege escalation.
5. **Keep `src/types/database.ts` in step with migrations.** It is hand-written.
   Adding a column or RPC in SQL without updating it produces confusing errors.
6. **Don't write campus facts from model knowledge.** An earlier pass invented
   PRP's location and departments. Cite an official vit.ac.in page, use OSM
   data, or leave it to crowdsourced tips. Unsourced content renders as
   "map data only".
7. **The guide chat may only know what it is given.** Its knowledge is
   `src/lib/journey.ts` (official steps, each citing a VIT document) plus
   APPROVED tips. Never loosen its prompt to "use general knowledge", and never
   add a journey item without a VIT source — a wrong document requirement can
   cost a student a trip. Re-check `journey.ts` against VIT's documents each
   admission year.
8. Give the user **SQL to paste**, never a filename — they once pasted
   `supabase/003_votes.sql` into the editor as if it were a statement.

## Security model

Authentication is Google via Supabase. Authorisation is `profiles.role`,
enforced by **RLS in Postgres** — route-handler checks exist only to return
tidy 401/403s.

```
fresher / senior  <  moderator  <  head_developer
```

- Any signed-in user can post. The fresher/senior split is currently cosmetic.
- Moderators approve / reject / take down. A written reason is **required**.
- Only head developers change roles, via the `set_user_role` RPC.
- Reputation comes from **approved** tips; a takedown retracts it.

Verified from outside the app: anon insert → `42501`, anon update → 0 rows.

## Migrations

`supabase/` holds `schema.sql` then `002`–`009`, all applied. They are
idempotent. There is no migration runner — the user pastes them into the
Supabase SQL editor by hand.

Note `008` and `009` fix bugs introduced by `006`; read their headers before
touching the trigger functions.

## Conventions

- TypeScript strict, functional components, `async/await`
- `kebab-case` files, `PascalCase` components
- Palette is **black + purple + blue + red** (`globals.css`). Amber is retired —
  do not reintroduce it. The full red→cyan rainbow is retired from headlines,
  buttons and rails too (user: "the rgb is feeling a bit too much"); the brand
  sweep is purple→blue only. The DEV badge is the one rainbow left.
- **Two themes: dark (true `#000` OLED) and light**, plus "system". Every colour
  must come from a token in `globals.css`. In TypeScript use `var(--c-red)` etc.
  and `tint(color, pct)` from `lib/utils` for transparency — never raw hex or
  `${hex}1f` suffixes, which can't follow the theme. SVG colours go through
  `style` or `currentColor`, because SVG attributes don't resolve `var()`.
- Comments explain *why*, not *what*, and flag traps rather than narrate code.

## Don't

- Don't commit `.env.local` (gitignored; verified never to have been committed)
- Don't strip `Co-Authored-By: Claude` trailers — the user uses them to tell
  their work from AI-assisted work
- Don't put `NEXT_PUBLIC_` on `GEMINI_API_KEY`; that would ship it to browsers
- Don't make `public/vit-campus-map.png` public — it is VIT's artwork, fine in
  a private repo, not for redistribution
