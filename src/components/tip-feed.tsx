"use client";

import type { Tip } from "@/types/database";
import { TipCard } from "./tip-card";

interface TipFeedProps {
  tips: Tip[];
  loading: boolean;
  error: string | null;
}

export function TipFeed({ tips, loading, error }: TipFeedProps) {
  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 py-16">
        {/* Animated amber pulse */}
        <div className="flex gap-1.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber" style={{ animationDelay: "0ms" }} />
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber" style={{ animationDelay: "150ms" }} />
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber" style={{ animationDelay: "300ms" }} />
        </div>
        <p className="font-mono text-xs text-muted">Loading tips...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-900 bg-red-950/30 p-6 text-center">
        <p className="mb-1 font-mono text-xs font-bold uppercase text-red-400">
          Connection Error
        </p>
        <p className="text-sm text-red-300/80">{error}</p>
        <p className="mt-3 font-mono text-[11px] text-muted">
          Supabase may not be configured yet — check .env.local
        </p>
      </div>
    );
  }

  if (tips.length === 0) {
    return (
      <div className="rounded-lg border border-border border-dashed p-12 text-center">
        <p className="mb-1 text-2xl">🎓</p>
        <p className="font-mono text-xs font-bold uppercase text-muted">
          No tips yet
        </p>
        <p className="mt-1 text-sm text-secondary">
          Switch to <span className="font-mono text-amber">Senior</span> role
          and be the first to share campus intel
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Count header */}
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] text-muted">
          {tips.length} tip{tips.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Tip cards */}
      {tips.map((tip) => (
        <TipCard key={tip.id} tip={tip} />
      ))}
    </div>
  );
}
