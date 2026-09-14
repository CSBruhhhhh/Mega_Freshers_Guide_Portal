"use client";

import { useEffect, useState } from "react";
import type { Category, Role, Tip } from "@/types/database";
import { Header } from "@/components/header";
import { CategoryFilter } from "@/components/category-filter";
import { TipFeed } from "@/components/tip-feed";
import { TipForm } from "@/components/tip-form";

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

  // Identifies the fetch the UI currently wants. If the stored result is for a
  // different key, we're still loading — so `loading` is derived below rather
  // than being a flag we'd have to set synchronously inside the effect.
  const requestKey = `${activeCategory ?? "all"}#${reloadCount}`;

  // ── Data fetching ──
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const params = activeCategory ? `?category=${activeCategory}` : "";
        const res = await fetch(`/api/tips${params}`);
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

    // Ignore an in-flight response if the filter changes before it lands.
    return () => {
      cancelled = true;
    };
  }, [activeCategory, requestKey]);

  const loading = result?.key !== requestKey;
  const tips = loading ? [] : result.tips;
  const error = loading ? null : result.error;

  // Show submit form for seniors and moderators only
  const canSubmit = role === "senior" || role === "moderator";

  return (
    <>
      <Header currentRole={role} onRoleChange={setRole} />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-5">
        {/* Category filter bar */}
        <CategoryFilter
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
        />

        {/* Two-panel layout on larger screens */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          {/* Tip feed — always visible */}
          <div className={canSubmit ? "flex-1 lg:order-1" : "w-full"}>
            <TipFeed tips={tips} loading={loading} error={error} />
          </div>

          {/* Submission form — only for seniors/moderators */}
          {canSubmit && (
            <div className="w-full shrink-0 lg:order-2 lg:w-80">
              <TipForm onSubmitted={() => setReloadCount((n) => n + 1)} />
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="border-t border-border py-4 text-center font-mono text-[10px] text-muted">
          MEGA FRESHERS&apos; GUIDE — built by seniors, for freshers ·
          crowdsourced campus intel
        </footer>
      </main>
    </>
  );
}
