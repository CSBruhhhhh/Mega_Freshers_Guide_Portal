"use client";

import { useEffect, useState, useCallback } from "react";
import type { Category, Role, Tip } from "@/types/database";
import { Header } from "@/components/header";
import { CategoryFilter } from "@/components/category-filter";
import { TipFeed } from "@/components/tip-feed";
import { TipForm } from "@/components/tip-form";

export default function Home() {
  // ── State ──
  const [role, setRole] = useState<Role>("fresher");
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [tips, setTips] = useState<Tip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Data fetching ──
  const loadTips = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = activeCategory ? `?category=${activeCategory}` : "";
      const res = await fetch(`/api/tips${params}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `HTTP ${res.status}`);
        return;
      }

      setTips(data.tips);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to connect to server"
      );
    } finally {
      setLoading(false);
    }
  }, [activeCategory]);

  useEffect(() => {
    loadTips();
  }, [loadTips]);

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
              <TipForm onSubmitted={loadTips} />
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
