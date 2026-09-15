"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CATEGORIES,
  type Category,
  type TipWithAuthor as Tip,
} from "@/types/database";
import { Header } from "@/components/header";
import { CategoryFilter } from "@/components/category-filter";
import { SearchBar } from "@/components/search-bar";
import { TipFeed } from "@/components/tip-feed";
import { TipForm } from "@/components/tip-form";
import { StatsBar } from "@/components/stats-bar";
import { ModerationQueue } from "@/components/moderation-queue";
import { Particles } from "@/components/particles";
import { TipModal } from "@/components/tip-modal";
import { ToastProvider } from "@/components/toast";
import { Welcome, COLLEGES, type College } from "@/components/welcome";
import { useViewer } from "@/lib/use-viewer";
import { AdminRoles } from "@/components/admin-roles";
import { AnimatePresence, motion } from "framer-motion";
import { CampusMap } from "@/components/campus-map";

type FeedResult = {
  key: string;
  tips: Tip[];
  error: string | null;
};

const EMPTY_COUNTS = Object.fromEntries(
  CATEGORIES.map((c) => [c, 0]),
) as Record<Category, number>;

function Portal() {
  const { viewer, signIn, signOut } = useViewer();
  const [viewMode, setViewMode] = useState<"feed" | "map">("feed");
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [approvedOnly, setApprovedOnly] = useState(false);
  const [moderatorTab, setModeratorTab] = useState<"queue" | "feed" | "roles">(
    "queue",
  );
  const [reloadCount, setReloadCount] = useState(0);
  // Votes only mean something if they can reorder the feed.
  const [sort, setSort] = useState<"top" | "new">("top");
  // The pitch is for newcomers. Returning visitors have read it and just want
  // the tips, so it starts collapsed for them and can be reopened.
  const [heroOpen, setHeroOpen] = useState(true);
  const [result, setResult] = useState<FeedResult | null>(null);
  const [openTip, setOpenTip] = useState<Tip | null>(null);
  // undefined = still reading localStorage, null = show the welcome screen.
  const [college, setCollege] = useState<College | null | undefined>(undefined);

  // Remember the campus so returning visitors skip the picker. Deferred a
  // frame so this reads as an external-store update rather than a synchronous
  // setState in the effect body.
  useEffect(() => {
    // setTimeout, not requestAnimationFrame: rAF never fires in a hidden or
    // backgrounded tab, so the page would sit on "Loading…" indefinitely.
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem("mfg:college");
        setCollege(COLLEGES.find((c) => c.id === saved) ?? null);
        // Anyone who's already picked a campus has seen the pitch.
        setHeroOpen(!saved);
      } catch {
        setCollege(null);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  function chooseCollege(next: College) {
    setCollege(next);
    try {
      localStorage.setItem("mfg:college", next.id);
    } catch {
      /* private mode - they'll just see the picker again next visit */
    }
  }

  function clearCollege() {
    setCollege(null);
    try {
      localStorage.removeItem("mfg:college");
    } catch {
      /* nothing to clear */
    }
  }

  // Everything is fetched once and filtered on the client, so switching
  // category or typing a search query is instant (and animated) instead of round-tripping the API.
  const requestKey = `${viewer?.profileId ?? "anon"}#${reloadCount}`;

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/tips");
        const data = await res.json();
        if (cancelled) return;

        setResult(
          res.ok
            ? { key: requestKey, tips: data.tips, error: null }
            : { key: requestKey, tips: [], error: data.error || `HTTP ${res.status}` },
        );
      } catch (err) {
        if (cancelled) return;
        setResult({
          key: requestKey,
          tips: [],
          error:
            err instanceof Error ? err.message : "Failed to connect to server",
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  const loading = result?.key !== requestKey;
  const error = loading ? null : result.error;

  // Memoised so the derived lists below don't recompute on every render.
  const allTips = useMemo(
    () => (loading ? [] : result.tips),
    [loading, result],
  );

  const counts = useMemo(() => {
    const next = { ...EMPTY_COUNTS };
    for (const tip of allTips) next[tip.category] += 1;
    return next;
  }, [allTips]);

  const visibleTips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = allTips.filter((t) => {
      const matchesCategory = !activeCategory || t.category === activeCategory;
      // Taken-down tips were live and are now known to be wrong, so they never
      // belong in the browsing feed — only moderators see them, in the queue.
      const notRemoved = t.status !== "removed";
      const matchesStatus = !approvedOnly || t.status === "approved";
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q) ||
        (t.location && t.location.toLowerCase().includes(q)) ||
        t.category.toLowerCase().includes(q);

      return notRemoved && matchesCategory && matchesStatus && matchesSearch;
    });

    return [...filtered].sort((a, b) =>
      sort === "top"
        ? (b.vote_score ?? 0) - (a.vote_score ?? 0) ||
          // Same score: newest first, so fresh tips aren't buried behind
          // equally-unvoted older ones.
          Date.parse(b.created_at) - Date.parse(a.created_at)
        : Date.parse(b.created_at) - Date.parse(a.created_at),
    );
  }, [allTips, activeCategory, approvedOnly, searchQuery, sort]);

  // Signing in is what grants posting. Moderation comes from the profile row
  // and is enforced by RLS — the UI hiding the button is only a convenience.
  const canSubmit = Boolean(viewer);
  const isModerator = viewer?.isModerator ?? false;
  const isHeadDeveloper = viewer?.isHeadDeveloper ?? false;
  const showQueue = isModerator && moderatorTab === "queue";
  // The roles tab exists only for head developers; a moderator landing on it
  // (e.g. after being demoted) falls back to the queue.
  const showRoles = isHeadDeveloper && moderatorTab === "roles";

  // Nothing rendered until we know the saved campus, so returning visitors
  // never see the welcome screen flash past.
  if (college === undefined) {
    return (
      <>
        <Particles />
        <div className="flex min-h-screen items-center justify-center">
          <p className="font-mono text-xs text-muted">Loading…</p>
        </div>
      </>
    );
  }

  if (college === null) {
    return (
      <>
        <Particles />
        <div aria-hidden className="dot-grid pointer-events-none fixed inset-0 -z-10" />
        <AnimatePresence mode="wait">
          <Welcome onSelect={chooseCollege} />
        </AnimatePresence>
      </>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", damping: 26, stiffness: 260 }}
    >
      <Header
        viewer={viewer}
        onSignIn={signIn}
        onSignOut={signOut}
        college={college}
        onChangeCollege={clearCollege}
      />

      {/* Fixed ambient layers */}
      <Particles />
      <div aria-hidden className="dot-grid pointer-events-none fixed inset-0 -z-10" />

      {/* Main container with clean breathing room */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        {/* ── Compact Hero & View Mode Switcher ── */}
        <section className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <button
              onClick={() => setHeroOpen((v) => !v)}
              aria-expanded={heroOpen}
              className="group flex cursor-pointer items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.25em] text-muted transition-colors hover:text-secondary"
            >
              <span className="text-purple">◆</span> Crowdsourced · unofficial · honest
              <span
                className={`text-muted/70 transition-transform duration-300 ${
                  heroOpen ? "rotate-180" : ""
                }`}
                aria-hidden
              >
                ▾
              </span>
            </button>

            <AnimatePresence initial={false}>
              {heroOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <h2 className="mt-1.5 max-w-2xl text-2xl font-black leading-tight tracking-tight sm:text-3xl lg:text-4xl">
                    The campus intel{" "}
                    <span className="gradient-text">orientation never gave you</span>.
                  </h2>
                  <p className="mt-2 max-w-xl text-xs leading-relaxed text-secondary sm:text-sm">
                    Real tips from seniors — late-night food spots, hostel block
                    realities, shortcut routes, and club reviews.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* View Mode Toggle (Feed vs Interactive Map) */}
          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-border bg-surface/80 p-1 backdrop-blur-md">
            <button
              onClick={() => setViewMode("feed")}
              className={`chamfer cursor-pointer px-3.5 py-1.5 font-mono text-xs font-bold transition-all active:scale-95 ${
                viewMode === "feed"
                  ? "bg-purple text-black shadow-[0_0_15px_rgba(177,74,255,0.4)]"
                  : "text-muted hover:text-foreground"
              }`}
            >
              📋 Tips Feed
            </button>
            <button
              onClick={() => setViewMode("map")}
              className={`chamfer cursor-pointer px-3.5 py-1.5 font-mono text-xs font-bold transition-all active:scale-95 ${
                viewMode === "map"
                  ? "bg-cyan text-black shadow-[0_0_15px_rgba(34,211,238,0.4)]"
                  : "text-muted hover:text-foreground"
              }`}
            >
              🗺️ Campus Map
            </button>
          </div>
        </section>

        {/* ── Stats Bar ── */}
        <div className="mb-6">
          <StatsBar tips={allTips} counts={counts} />
        </div>

        {/* ── Mode 1: Interactive Campus Map ── */}
        {viewMode === "map" ? (
          <div className="animate-fade-up">
            <CampusMap />
          </div>
        ) : (
          /* ── Mode 2: Standard Tips Feed & Moderator View ── */
          <>
            {/* Moderator sub-nav */}
            {isModerator && (
              <div className="animate-fade-up mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-red-light">
                    🛡 Moderator control
                  </span>
                  <div className="flex gap-1 rounded-lg border border-border bg-surface/70 p-1">
                    {(
                      isHeadDeveloper
                        ? (["queue", "feed", "roles"] as const)
                        : (["queue", "feed"] as const)
                    ).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setModeratorTab(tab)}
                        className={`chamfer cursor-pointer px-3 py-1 font-mono text-[11px] transition-all active:scale-95 ${
                          moderatorTab === tab
                            ? "bg-red/15 font-bold text-red-light shadow-[0_0_18px_-6px_var(--red)]"
                            : "text-muted hover:text-foreground"
                        }`}
                      >
                        {tab === "queue"
                          ? "AI Review Queue"
                          : tab === "feed"
                            ? "Campus Feed"
                            : "⚙ Roles"}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="font-mono text-[10px] text-muted">
                  {showRoles
                    ? "Grant or revoke access by email"
                    : "Review AI-flagged duplicates & conflicts"}
                </p>
              </div>
            )}

            {showRoles ? (
              <AdminRoles />
            ) : showQueue ? (
              <ModerationQueue onQueueUpdated={() => setReloadCount((n) => n + 1)} />
            ) : (
              <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
                {/* Feed column */}
                <div className="min-w-0 space-y-4">
                  {/* Search & Category Filter Section */}
                  <div className="space-y-3 rounded-xl border border-border/60 bg-surface/40 p-3.5 backdrop-blur-md">
                    <SearchBar
                      value={searchQuery}
                      onChange={setSearchQuery}
                      resultCount={visibleTips.length}
                      totalCount={allTips.length}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-border/40">
                      <CategoryFilter
                        activeCategory={activeCategory}
                        onCategoryChange={setActiveCategory}
                        counts={counts}
                        total={allTips.length}
                      />

                      <div className="flex items-center gap-1.5">
                        {/* Sort — votes are meaningless if they can't reorder */}
                        <div
                          role="group"
                          aria-label="Sort tips"
                          className="flex items-center gap-0.5 rounded-md border border-border bg-surface/60 p-0.5"
                        >
                          {(["top", "new"] as const).map((mode) => (
                            <button
                              key={mode}
                              onClick={() => setSort(mode)}
                              aria-pressed={sort === mode}
                              title={
                                mode === "top"
                                  ? "Highest voted first"
                                  : "Most recent first"
                              }
                              className={`chamfer cursor-pointer px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-all active:scale-95 ${
                                sort === mode
                                  ? "bg-purple/20 font-bold text-purple-light"
                                  : "text-muted hover:text-foreground"
                              }`}
                            >
                              {mode === "top" ? "▲ Top" : "◉ New"}
                            </button>
                          ))}
                        </div>

                        <button
                          onClick={() => setApprovedOnly((v) => !v)}
                          aria-pressed={approvedOnly}
                          title="Show only tips a moderator has approved"
                          className={`chamfer cursor-pointer border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-all active:scale-95 ${
                            approvedOnly
                              ? "border-green/50 bg-green/15 text-green"
                              : "border-border bg-surface/60 text-muted hover:border-border-bright hover:text-foreground"
                          }`}
                        >
                          {approvedOnly ? "✓ Verified only" : "Verified only"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Feed Header */}
                  <div className="flex items-center justify-between px-1">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                      {loading
                        ? "Loading…"
                        : `${visibleTips.length} tip${visibleTips.length === 1 ? "" : "s"}${
                            searchQuery ? ` matching "${searchQuery}"` : ""
                          }${activeCategory ? ` in ${activeCategory}` : ""}`}
                    </p>

                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery("")}
                        className="font-mono text-[10px] text-purple-light hover:underline"
                      >
                        Clear search
                      </button>
                    )}
                  </div>

                  {/* Tips Feed */}
                  <TipFeed
                    tips={visibleTips}
                    loading={loading}
                    error={error}
                    onOpen={setOpenTip}
                  />
                </div>

                {/* Sidebar */}
                <aside className="space-y-4 lg:sticky lg:top-32">
                  {canSubmit ? (
                    <TipForm onSubmitted={() => setReloadCount((n) => n + 1)} />
                  ) : (
                    <div className="panel hud relative p-5">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-purple-light">
                        Got intel of your own?
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-secondary">
                        Switch your role to{" "}
                        <span className="font-mono text-purple-light">Senior</span> in
                        the top right to submit a tip. Everything you post gets
                        AI-screened, then reviewed by a moderator.
                      </p>
                    </div>
                  )}

                  <div className="panel p-5">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-blue-light">
                      How moderation works
                    </p>
                    <ol className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-secondary">
                      {[
                        "You submit a tip with optional photo/video.",
                        "AI compares it to existing tips in that category.",
                        "It flags near-duplicates and contradictions.",
                        "A moderator approves or rejects it.",
                      ].map((step, i) => (
                        <li key={i} className="flex gap-2.5">
                          <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-surface-3 font-mono text-[9px] text-purple-light">
                            {i + 1}
                          </span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                </aside>
              </div>
            )}
          </>
        )}
      </main>

      {/* Tip Detail Lightbox Modal */}
      <TipModal tip={openTip} onClose={() => setOpenTip(null)} />

      <footer className="mt-10 border-t border-border">
        <div className="spectrum-bg h-px w-full opacity-50" />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 font-mono text-[10px] text-muted">
          <span>MEGA FRESHERS&apos; GUIDE — built by seniors, for freshers</span>

          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted/70">
            <Link
              href="/privacy"
              className="underline decoration-dotted transition-colors hover:text-secondary"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="underline decoration-dotted transition-colors hover:text-secondary"
            >
              Terms
            </Link>
            <span>not affiliated with VIT administration</span>
          </span>
        </div>
      </footer>
    </motion.div>
  );
}

export default function Home() {
  return (
    <ToastProvider>
      <Portal />
    </ToastProvider>
  );
}
