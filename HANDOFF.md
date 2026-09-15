# Handoff

Written 15 Sep 2026, at the end of the session that built most of this. Read
`CLAUDE.md` first for the rules; this file is the context behind them.

---

## Where the project actually is

Deployed, working, and demonstrable. Everything below is verified against the
live database, not assumed:

| Feature | State |
|---|---|
| Tips CRUD | ✅ |
| AI moderation (Gemini) | ✅ duplicate caught at 0.98, contradiction flagged as conflict at 0.75, unrelated tip clean |
| Voting | ✅ upvote → 1, second voter → 2, switch to downvote → 0, clear → 1 |
| Reputation | ✅ approve gave approved=1 karma=1; takedown returned it to 0/0 |
| Media upload | ✅ upload + public read both 200 |
| Google auth | ✅ sign-in works, profile auto-created |
| RLS | ✅ anon insert `42501`, anon update 0 rows |
| Moderator reasons / takedowns | ✅ API refuses without a reason |
| Campus map | ✅ static HD SVG |
| Deployment | ✅ live on Vercel, auto-deploys on push to `main` |
| Moderator queue + ⚙ Roles tab | ✅ clicked through in the live UI by the user (confirmed 15 Sep 2026) |

The moderator bar has three tabs. Moderators see **AI Review Queue** and
**Campus Feed**; only a `head_developer` also sees **⚙ Roles**. All work.

---

## Outstanding work

1. **Clean the test data.** Only "Smoke test tip" is test data — the user
   confirmed the other approved tips (dhaba pair, water bottle, DevJams) stay.
   Delete via the SQL editor; `tips` deletes cascade to moderation/votes/replies
   and the reputation trigger recounts the author.
2. **Add demo viewers to Google's test-user list** —
   console.cloud.google.com/auth/audience?project=megafreshersguide. Without
   this they get `403: access_denied`. The app is deliberately NOT published.
3. **Stale `master` branch on GitHub.** It is 3 commits behind `main` (at
   `be90cbe`) and is still GitHub's default branch. The user said to leave it
   for now — don't delete it without asking.
4. **Replies** — `replies` table exists from migration 004 (threading via
   `parent_id`, own moderation columns). Nothing in the UI touches it. The user
   asked for groundwork only.
5. **PRP has no footprint on the map.** OpenStreetMap has no building for it —
   it opened Feb 2023 and nobody mapped it. Its *detail page* works (sourced
   from vit.ac.in); it just has no clickable shape.

---

## Things that will confuse you

### The codebase had two authors

Antigravity (Google's agent) worked in the same directory for the first half of
this project. That is why some files have a different comment voice, and why
`docs/schema-draft.sql` exists alongside `supabase/schema.sql`.

It also produced **fabricated campus facts** presented as senior knowledge —
wrong location and departments for PRP, SCOPE/SITE placed in TT when they are
in SJT. Those were corrected against official vit.ac.in pages and the data now
carries provenance. If you find confident-sounding campus claims with no
source, distrust them.

### The map went through four iterations

Raster screenshot → OSM vector + Leaflet → interactive polygons → **static SVG
with no interactivity**, which is where it landed. The user explicitly asked to
remove the clickable areas. `scripts/build-campus-map.py` regenerates
`public/vit-campus-hd.svg` from `src/lib/campus.geojson.json`; it validates its
own XML before finishing, because an unescaped `&` once shipped a blank file.

### Migrations 007–009 fix migrations 006

- `006` created a **partial** unique index but used `on conflict (user_id)`,
  which Postgres cannot infer. The trigger raised, and being `AFTER INSERT ON
  auth.users` it rolled back **the entire signup**. Google sign-in failed with
  "Database error saving new user".
- `006`'s `protect_profile_role()` could not tell an API caller from internal
  work, so it silently reverted `sync_profile_reputation()`'s own updates —
  reputation stopped working with no error anywhere.
- `009` narrowed role changes from moderators to head developers only.

### The user

Two months into first year, knows Java OOP and basic Python. Web development is
new. They are good at spotting problems ("the bckg???", "increase opacity",
"table comes back as fresher") and that feedback drove most of the UI quality —
but explain *why*, not just *what*, and don't assume web vocabulary.

They value good UI highly and will push back when it is not good enough. That
is worth listening to.

---

## Design direction

The user rates good UI as very important and will tell you when it isn't. Their
specific feedback drove nearly every real improvement, so show them the result
and ask — don't declare a design finished on your own.

### Principle: content first

**The tips are the product, so they must be the most prominent thing on the
page.** An audit on 15 Sep found the opposite: stats, a boxed toolbar, a tag row
and the sidebar all out-shouted the cards, and almost everything was 9–11px
monospace so nothing had hierarchy.

The pass that followed:

- **Tip card** — 18px bold title as the hero, 15px sans body, metadata demoted to
  a quiet line above, author moved to a footer. Monospace is now for genuine
  metadata only, not body text.
- **Toolbar** — removed the bordered box around search and filters; controls
  should recede.
- **Search** — removed the "quick search" tag row. It duplicated both the search
  box and the category pills.
- **Stats** — colour moved from the tile fill into the number. Four tinted tiles
  plus a rainbow bar was four competing colours before any content.

### Already tried, don't repeat

- **Amber palette** — retired. Black + purple + blue + red.
- **Background watermark marquee** — removed twice. At 7rem it sat behind the
  feed and made cards unreadable.
- **Four ambient layers** was too many. Current: particles, dot grid, header
  ticker.
- **White logo plates** — VIT's wordmarks are white, so they vanished. Plate
  colour follows each logo's `logoTone`.
- **Gradient ping-pong** — `gradient-drift` reverses at 50% and reads as a
  wobble. Use the one-way `badge-shift` loop.
- **Figma** — its AI integration only *reads* existing designs, so it adds
  nothing without a designer. The design canvas creates mockups; use that to
  compare layouts before coding.

### Highest-leverage next targets

1. **Moderator queue** — built fast, never had a design pass, and is the densest
   screen in the app.
2. **Mobile** — only spot-checked at 375px. The new card layout and the sidebar
   stacking are untested on a phone.
3. **Type scale** — sizes are still ad hoc (`text-[10px]`, `[11px]`, `[13px]`…).
   A defined scale in `globals.css` would make the whole app feel more
   deliberate.
4. **The sidebar "How moderation works" panel** — static explainer shown on
   every visit. Candidate for collapsing, like the hero.
5. **Empty states** — the three campuses with no data, and a category with zero
   tips, are functional but plain.

### Verifying visual changes

Screenshots from the browser pane are unreliable in this environment — they
often return stale frames or black bands. **Confirm rendering by querying the
DOM** (element exists, `naturalWidth > 0`, computed styles), and ask the user to
look for anything aesthetic. Also note cards use a scroll-reveal that starts at
`opacity: 0`; force `.reveal-in` before capturing or they look blank.

---

## Credentials

All in `.env.local`, gitignored, verified never committed:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — public by
  design, protected by RLS
- `GEMINI_API_KEY` — server-side only

The same three are set in Vercel's project settings. The Supabase project ref is in `.env.local`. The user's Google account for this project is
`chaitanya19hk108@gmail.com` (**not** the address in the session context), and
they are `head_developer`.

---

## If something breaks

| Symptom | Cause |
|---|---|
| Site not responding on :3000 | `npm run dev` isn't running |
| Stuck on "Loading…" | State bootstrap not resolving — check for `requestAnimationFrame` |
| `Database error saving new user` | Signup trigger raising; see 007 |
| Role change "doesn't stick" | A trigger reverted it; see 008 |
| Moderator actions 401/403 | Not signed in, or profile role isn't moderator |
| Sign-in `403: access_denied` | Not on Google's test-user list |
| Vercel not deploying | It only builds branches it saw pushed; push a commit |

**Diagnose by querying, not assuming.** Most of the wasted time in this project
came from believing an operation's return value instead of checking the result.
