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

### Not yet verified end-to-end

**The moderator queue and the ⚙ Roles tab have never been clicked through in
the browser by a signed-in moderator.** Every underlying piece is tested — the
API refuses unauthenticated callers, RLS blocks direct writes, the SQL
functions exist and deny anon — but nobody has watched approve/reject work in
the real UI. **Start here.**

---

## Outstanding work

1. **Test the moderator queue + Roles tab** (above).
2. **Clean the test data.** The DB still has "Smoke test tip", a deliberate
   duplicate/contradiction pair about the Gate 1 dhaba, "Carry a water bottle to
   8am labs", and a takedown-test tip. A judge should not see these.
3. **Add demo viewers to Google's test-user list** —
   console.cloud.google.com/auth/audience?project=megafreshersguide. Without
   this they get `403: access_denied`. The app is deliberately NOT published.
4. **Delete the stale `master` branch on GitHub** and make `main` the default.
   Both currently point at the same commit.
5. **Replies** — `replies` table exists from migration 004 (threading via
   `parent_id`, own moderation columns). Nothing in the UI touches it. The user
   asked for groundwork only.
6. **PRP has no footprint on the map.** OpenStreetMap has no building for it —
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

## Credentials

All in `.env.local`, gitignored, verified never committed:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — public by
  design, protected by RLS
- `GEMINI_API_KEY` — server-side only

The same three are set in Vercel's project settings. Supabase project ref is
`rduvpnoerrfgoifsgofl`. The user's Google account for this project is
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
