"use client";

import { useEffect, useState } from "react";
import type { Category, Role, Tip } from "@/types/database";
import { Header } from "@/components/header";
import { CategoryFilter } from "@/components/category-filter";
import { TipFeed } from "@/components/tip-feed";
import { TipForm } from "@/components/tip-form";
import { ModerationQueue } from "@/components/moderation-queue";

type FeedResult = {
  key: string;
  tips: Tip[];
  error: string | null;
};

export default function Home() {
  // ── State ──
  const [role, setRole] = useState<Role>("fresher");
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState<FeedResult | null>(null);
  const [approvedOnly, setApprovedOnly] = useState(false);
  const [moderatorTab, setModeratorTab] = useState<"queue" | "feed">("queue");

  // Identifies the fetch the UI currently wants.
  const requestKey = `${activeCategory ?? "all"}#${approvedOnly ? "approved" : "all"}#${reloadCount}`;

  // ── Data fetching for public feed ──
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const params = new URLSearchParams();
        if (activeCategory) params.set("category", activeCategory);
        if (approvedOnly) params.set("status", "approved");

        const res = await fetch(`/api/tips?${params.toString()}`);
        const data = await res.json();
        if (cancelled) return;

        setResult(
          res.ok
            ? { key: requestKey, tips: data.tips, error: null }
            : {
                key: requestKey,
                tips: [],
                error: data.error || `HTTP ${res.status}`,
              },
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
  }, [activeCategory, approvedOnly, requestKey]);

  const loading = result?.key !== requestKey;
  const tips = loading ? [] : result.tips;
  const error = loading ? null : result.error;

  const canSubmit = role === "senior" || role === "moderator";
  const isModerator = role === "moderator";

  return (
    <>
      <Header currentRole={role} onRoleChange={setRole} />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-5">
        {/* Moderator Mode Banner & Sub-nav */}
        {isModerator ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-amber">
                🛡️ MODERATOR CONTROL:
              </span>
              <div className="flex gap-1 rounded-md border border-border bg-card p-1">
                <button
                  onClick={() => setModeratorTab("queue")}
                  className={`cursor-pointer rounded px-3 py-1 font-mono text-xs transition-colors ${
                    moderatorTab === "queue"
                      ? "bg-amber text-black font-bold"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  AI Review Queue
                </button>
                <button
                  onClick={() => setModeratorTab("feed")}
                  className={`cursor-pointer rounded px-3 py-1 font-mono text-xs transition-colors ${
                    moderatorTab === "feed"
                      ? "bg-amber text-black font-bold"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  Campus Feed
                </button>
              </div>
            </div>

            <p className="font-mono text-[11px] text-muted">
              Review AI-flagged duplicates &amp; conflicts
            </p>
          </div>
        ) : (
          /* Category filter bar for normal browsing */
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CategoryFilter
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
            />

            {/* Verified Only Toggle */}
            <label className="flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-muted hover:text-foreground">
              <input
                type="checkbox"
                checked={approvedOnly}
                onChange={(e) => setApprovedOnly(e.target.checked)}
                className="h-3 w-3 rounded border-border accent-amber"
              />
              Verified Only
            </label>
          </div>
        )}

        {/* Main Display: Moderator Queue vs Standard Feed */}
        {isModerator && moderatorTab === "queue" ? (
          <ModerationQueue onQueueUpdated={() => setReloadCount((n) => n + 1)} />
        ) : (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
            {/* Tip feed */}
            <div className={canSubmit ? "flex-1 lg:order-1" : "w-full"}>
              <TipFeed tips={tips} loading={loading} error={error} />
            </div>

            {/* Submission form */}
            {canSubmit && (
              <div className="w-full shrink-0 lg:order-2 lg:w-80">
                <TipForm onSubmitted={() => setReloadCount((n) => n + 1)} />
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <footer className="border-t border-border py-4 text-center font-mono text-[10px] text-muted">
          MEGA FRESHERS&apos; GUIDE — built by seniors, for freshers ·
          crowdsourced campus intel
        </footer>
      </main>
    </>
  );
}
