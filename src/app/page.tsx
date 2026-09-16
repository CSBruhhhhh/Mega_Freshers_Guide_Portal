"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CATEGORIES,
  type Category,
  type TipWithAuthor as Tip,
} from "@/types/database";
import { Header } from "@/components/header";
import { SearchBar } from "@/components/search-bar";
import { TipFeed } from "@/components/tip-feed";
import { ModerationQueue } from "@/components/moderation-queue";
import { Particles } from "@/components/particles";
import { TipModal } from "@/components/tip-modal";
import { ToastProvider } from "@/components/toast";
import { Welcome, COLLEGES, type College } from "@/components/welcome";
import { useViewer } from "@/lib/use-viewer";
import { AdminRoles } from "@/components/admin-roles";
import { AnimatePresence, motion } from "framer-motion";
import { CampusMap } from "@/components/campus-map";
import { Segmented } from "@/components/segmented";
import { HomeBento } from "@/components/home-bento";
import { GuideChat } from "@/components/guide-chat";
import { PostTipModal } from "@/components/post-tip-modal";
import { CATEGORY_COLOR, CATEGORY_EMOJI, capitalize, tint } from "@/lib/utils";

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
  const [postOpen, setPostOpen] = useState(false);
  const [result, setResult] = useState<FeedResult | null>(null);
  const [openTip, setOpenTip] = useState<Tip | null>(null);
  // undefined = still reading localStorage, null = show the welcome screen.
  const [college, setCollege] = useState<College | null | undefined>(undefined);

  // Remember the campus so returning visitors skip the picker. Deferred a
  // tick so this reads as an external-store update rather than a synchronous
  // setState in the effect body.
  useEffect(() => {
    // setTimeout, not requestAnimationFrame: rAF never fires in a hidden or
    // backgrounded tab, so the page would sit on "Loading…" indefinitely.
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem("mfg:college");
        setCollege(COLLEGES.find((c) => c.id === saved) ?? null);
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

  // A refresh after posting keeps the previous tips on screen, so the bento
  // doesn't flash back to skeletons every time something changes.
  const loading = result === null;
  const error = result?.error ?? null;

  // Memoised so the derived lists below don't recompute on every render.
  const allTips = useMemo(() => result?.tips ?? [], [result]);

  const counts = useMemo(() => {
    const next = { ...EMPTY_COUNTS };
    for (const tip of allTips) {
      if (tip.status !== "removed") next[tip.category] += 1;
    }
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

  // "Copy link" in the modal shares ?tip=<id>. Open that tip once the feed has
  // loaded. Deferred with setTimeout for the same reason as the college
  // bootstrap: no synchronous setState in an effect body, and rAF would stall
  // in a background tab.
  const [deepLinkHandled, setDeepLinkHandled] = useState(false);
  useEffect(() => {
    if (loading || deepLinkHandled) return;
    const timer = setTimeout(() => {
      setDeepLinkHandled(true);
      const id = new URLSearchParams(window.location.search).get("tip");
      const match = id ? allTips.find((t) => t.id === id) : undefined;
      if (match) setOpenTip(match);
    }, 0);
    return () => clearTimeout(timer);
  }, [loading, deepLinkHandled, allTips]);

  // Stable identity: TipModal re-subscribes its Escape listener when this changes.
  const closeTip = useCallback(() => {
    setOpenTip(null);
    // Drop ?tip= so a refresh doesn't reopen a tip the reader already closed.
    if (new URLSearchParams(window.location.search).has("tip")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const closePost = useCallback(() => setPostOpen(false), []);

  const filtersActive = Boolean(searchQuery.trim() || activeCategory || approvedOnly);

  function resetFilters() {
    setSearchQuery("");
    setActiveCategory(null);
    setApprovedOnly(false);
  }

  // Posting needs an account; signed-out visitors get the sign-in flow instead.
  function startPost() {
    if (viewer) setPostOpen(true);
    else void signIn();
  }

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
          <span className="flex gap-1.5" aria-label="Loading">
            {["bg-red", "bg-purple", "bg-blue"].map((c, i) => (
              <span
                key={c}
                className={`h-1.5 w-1.5 animate-glow-pulse rounded-full ${c}`}
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </span>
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
      className="flex min-h-screen flex-col"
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:pt-10">
        {/* ── Heading & view switch ── */}
        <section className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <h2 className="max-w-2xl text-3xl font-black leading-[1.08] tracking-tight sm:text-4xl">
              The campus intel{" "}
              <span className="gradient-text">orientation never gave you</span>.
            </h2>
            <p className="mt-2 text-sm text-secondary">
              Real tips from VIT Vellore seniors, checked by moderators.
            </p>
          </div>

          <Segmented
            id="view-mode"
            ariaLabel="View"
            value={viewMode}
            onChange={setViewMode}
            className="self-start sm:self-auto"
            options={[
              { value: "feed", label: "✦ Home" },
              { value: "map", label: "🗺️ Campus map", tone: "var(--cyan)" },
            ]}
          />
        </section>

        {viewMode === "map" ? (
          <div className="animate-fade-up">
            <CampusMap />
          </div>
        ) : (
          <>
            {/* Moderator sub-nav */}
            {isModerator && (
              <div className="animate-fade-up mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red/20 bg-red/[0.04] p-2 pl-4">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-red/15 text-sm">
                    🛡
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold leading-tight text-foreground">
                      Moderator tools
                    </p>
                    <p className="text-2xs text-muted">
                      {showRoles
                        ? "Grant or revoke access by email"
                        : showQueue
                          ? "Review AI-flagged duplicates & conflicts"
                          : "Browsing as readers see it"}
                    </p>
                  </div>
                </div>

                <Segmented
                  id="mod-tab"
                  ariaLabel="Moderator view"
                  size="sm"
                  value={moderatorTab}
                  onChange={setModeratorTab}
                  options={[
                    { value: "queue", label: "Review queue", tone: "var(--red)" },
                    { value: "feed", label: "Home", tone: "var(--red)" },
                    ...(isHeadDeveloper
                      ? [{ value: "roles" as const, label: "⚙ Roles", tone: "var(--red)" }]
                      : []),
                  ]}
                />
              </div>
            )}

            {showRoles ? (
              <AdminRoles />
            ) : showQueue ? (
              <ModerationQueue onQueueUpdated={() => setReloadCount((n) => n + 1)} />
            ) : (
              <>
                <HomeBento
                  tips={allTips}
                  loading={loading}
                  counts={counts}
                  activeCategory={activeCategory}
                  onCategory={setActiveCategory}
                  onOpenTip={setOpenTip}
                  onOpenMap={() => {
                    setViewMode("map");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  onPost={startPost}
                />

                {/* ── All tips ── */}
                <section id="tips" className="mt-14 scroll-mt-28">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2 className="text-2xl font-bold tracking-tight">All tips</h2>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                        {loading ? (
                          "Loading tips…"
                        ) : (
                          <>
                            <span>
                              <span className="font-semibold text-foreground">
                                {visibleTips.length}
                              </span>{" "}
                              tip{visibleTips.length === 1 ? "" : "s"}
                              {searchQuery.trim() && <> matching “{searchQuery.trim()}”</>}
                            </span>
                            {activeCategory && (
                              <button
                                onClick={() => setActiveCategory(null)}
                                className="chip cursor-pointer transition-opacity hover:opacity-80"
                                style={{
                                  color: CATEGORY_COLOR[activeCategory],
                                  background: `${tint(CATEGORY_COLOR[activeCategory], 13)}`,
                                }}
                                title="Clear category"
                              >
                                {CATEGORY_EMOJI[activeCategory]} {capitalize(activeCategory)} ✕
                              </button>
                            )}
                            {filtersActive && (
                              <button
                                onClick={resetFilters}
                                className="cursor-pointer text-purple-light underline-offset-2 hover:underline"
                              >
                                Reset
                              </button>
                            )}
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setApprovedOnly((v) => !v)}
                        aria-pressed={approvedOnly}
                        title="Show only tips a moderator has approved"
                        className={`btn btn-sm ${approvedOnly ? "btn-success" : "btn-ghost"}`}
                      >
                        <span
                          className={`grid h-3.5 w-3.5 place-items-center rounded-[4px] border text-[9px] transition-colors ${
                            approvedOnly ? "border-green bg-green text-on-color" : "border-border-bright"
                          }`}
                          aria-hidden
                        >
                          {approvedOnly && "✓"}
                        </span>
                        Verified only
                      </button>

                      <Segmented
                        id="sort"
                        ariaLabel="Sort tips"
                        size="sm"
                        value={sort}
                        onChange={setSort}
                        options={[
                          { value: "top", label: "Top", title: "Highest voted first" },
                          { value: "new", label: "New", title: "Most recent first" },
                        ]}
                      />

                      <button onClick={startPost} className="btn btn-sm btn-primary">
                        + Post a tip
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <SearchBar
                      value={searchQuery}
                      onChange={setSearchQuery}
                      resultCount={visibleTips.length}
                    />
                  </div>

                  <div className="mt-5">
                    <TipFeed
                      tips={visibleTips}
                      loading={loading}
                      error={error}
                      onOpen={setOpenTip}
                      filtered={filtersActive}
                      onResetFilters={resetFilters}
                      canSubmit={canSubmit}
                      onSignIn={signIn}
                    />
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </main>

      <TipModal tip={openTip} onClose={closeTip} />
      <PostTipModal
        open={postOpen}
        onClose={closePost}
        onSubmitted={() => setReloadCount((n) => n + 1)}
      />
      <GuideChat
        onOpenTip={(id) => {
          const tip = allTips.find((t) => t.id === id);
          if (tip) setOpenTip(tip);
        }}
      />

      <footer className="border-t border-border/60">
        <div className="spectrum-bg h-px w-full opacity-40" />
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="gradient-text text-sm font-black tracking-tight">
              MEGA FRESHERS&apos; GUIDE
            </p>
            <p className="mt-1 text-xs text-muted">
              Built by seniors, for freshers. Not affiliated with VIT.
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-5 text-xs text-muted">
            <Link href="/join" className="transition-colors hover:text-foreground">
              Joining VIT
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-foreground">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-foreground">
              Terms
            </Link>
            <button
              onClick={clearCollege}
              className="cursor-pointer transition-colors hover:text-foreground"
            >
              Change campus
            </button>
          </nav>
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
