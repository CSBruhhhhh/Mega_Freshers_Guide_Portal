"use client";

import type { TipWithAuthor as Tip } from "@/types/database";
import { TipCard } from "./tip-card";

interface TipFeedProps {
  tips: Tip[];
  loading: boolean;
  error: string | null;
  onOpen: (tip: Tip) => void;
  /** True when search / category / verified narrowed the list. */
  filtered?: boolean;
  onResetFilters?: () => void;
  canSubmit?: boolean;
  onSignIn?: () => Promise<void>;
}

/** Mirrors the real card's shape, so loading doesn't jolt the layout. */
function Skeleton({ index }: { index: number }) {
  return (
    <div
      className="panel animate-fade-up flex gap-4 p-4 sm:p-5"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div className="flex w-8 shrink-0 flex-col items-center gap-2 pt-1">
        <div className="skeleton h-4 w-4" />
        <div className="skeleton h-3 w-5" />
        <div className="skeleton h-4 w-4" />
      </div>
      <div className="flex-1">
        <div className="flex gap-2">
          <div className="skeleton h-3 w-16" />
          <div className="skeleton h-3 w-24" />
        </div>
        <div className="skeleton mt-3 h-5 w-3/4" />
        <div className="mt-3 space-y-2">
          <div className="skeleton h-3.5 w-full" />
          <div className="skeleton h-3.5 w-11/12" />
          <div className="skeleton h-3.5 w-2/3" />
        </div>
        <div className="mt-4 border-t border-border/50 pt-3">
          <div className="skeleton h-3 w-28" />
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: string;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="panel animate-scale-in relative overflow-hidden px-6 py-14 text-center">
      <span
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-6 h-32 w-48 -translate-x-1/2 rounded-full bg-purple/15 blur-3xl"
      />
      <div className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-border-bright bg-surface-2 text-2xl shadow-[0_10px_30px_-12px_rgba(177,74,255,0.6)]">
        {icon}
      </div>
      <p className="relative mt-4 text-lg font-bold">{title}</p>
      <p className="relative mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-secondary">
        {body}
      </p>
      {action && <div className="relative mt-5">{action}</div>}
    </div>
  );
}

export function TipFeed({
  tips,
  loading,
  error,
  onOpen,
  filtered = false,
  onResetFilters,
  canSubmit = false,
  onSignIn,
}: TipFeedProps) {
  if (loading) {
    return (
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} index={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        icon="⚠️"
        title="Couldn't load tips"
        body={error}
        action={
          <button onClick={() => window.location.reload()} className="btn btn-ghost">
            Try again
          </button>
        }
      />
    );
  }

  if (tips.length === 0) {
    // Two different situations that used to share one message: nothing
    // matches your filters (fixable in one click) vs. nothing exists at all.
    return filtered ? (
      <EmptyState
        icon="🔍"
        title="Nothing matches that"
        body="Try a different word, another category, or include tips still waiting on review."
        action={
          onResetFilters && (
            <button onClick={onResetFilters} className="btn btn-ghost">
              Clear filters
            </button>
          )
        }
      />
    ) : (
      <EmptyState
        icon="🎓"
        title="No tips here yet"
        body="This is the part where a senior drops the thing they wish they'd known in week one."
        action={
          canSubmit ? (
            <p className="text-xs text-muted">Hit “+ Post a tip” above to post the first one.</p>
          ) : (
            onSignIn && (
              <button onClick={() => void onSignIn()} className="btn btn-primary">
                Sign in to post the first tip →
              </button>
            )
          )
        }
      />
    );
  }

  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      {tips.map((tip, i) => (
        <TipCard key={tip.id} tip={tip} index={i} onOpen={onOpen} />
      ))}
    </div>
  );
}
