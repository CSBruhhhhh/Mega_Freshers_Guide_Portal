"use client";

import type { TipWithAuthor as Tip } from "@/types/database";
import { TipCard } from "./tip-card";

interface TipFeedProps {
  tips: Tip[];
  loading: boolean;
  error: string | null;
  onOpen: (tip: Tip) => void;
}

function Skeleton({ index }: { index: number }) {
  return (
    <div
      className="panel animate-fade-up p-4"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div className="flex gap-3">
        <div className="skeleton h-9 w-9 shrink-0 rounded-lg" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3.5 w-2/3" />
          <div className="flex gap-1.5">
            <div className="skeleton h-3 w-14" />
            <div className="skeleton h-3 w-16" />
            <div className="skeleton h-3 w-20" />
          </div>
        </div>
      </div>
      <div className="mt-3 space-y-1.5 border-t border-border/60 pt-3">
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-4/5" />
      </div>
    </div>
  );
}

export function TipFeed({ tips, loading, error, onOpen }: TipFeedProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} index={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel animate-scale-in relative border-red-dark/60 p-6 text-center">
        <span className="spectrum-bg absolute inset-x-0 top-0 h-px opacity-80" />
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-red-light">
          ⚠ Connection error
        </p>
        <p className="mt-2 text-sm text-red-light/80">{error}</p>
        <p className="mt-3 font-mono text-[10px] text-muted">
          Supabase may not be configured — check .env.local
        </p>
      </div>
    );
  }

  if (tips.length === 0) {
    return (
      <div className="panel hud animate-scale-in relative border-dashed p-12 text-center">
        <p className="mb-2 text-3xl">🎓</p>
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-secondary">
          No tips here yet
        </p>
        <p className="mt-1.5 text-sm text-muted">
          Switch to{" "}
          <span className="font-mono text-purple-light">Senior</span> and be the
          first to drop some campus intel.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {tips.map((tip, i) => (
        <TipCard key={tip.id} tip={tip} index={i} onOpen={onOpen} />
      ))}
    </div>
  );
}
