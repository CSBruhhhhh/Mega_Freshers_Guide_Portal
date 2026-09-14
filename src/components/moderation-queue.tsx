"use client";

import { useEffect, useState, useCallback } from "react";
import type { ModerationQueueItem } from "@/app/api/moderation/route";
import type { TipStatus } from "@/types/database";
import { CATEGORY_EMOJI, STATUS_STYLES, relativeTime, capitalize } from "@/lib/utils";

interface ModerationQueueProps {
  onQueueUpdated?: () => void;
}

export function ModerationQueue({ onQueueUpdated }: ModerationQueueProps) {
  const [items, setItems] = useState<ModerationQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("status", statusFilter);
      if (flaggedOnly) params.set("flagged", "true");

      const res = await fetch(`/api/moderation?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `HTTP ${res.status}`);
        return;
      }

      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load moderation queue");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, flaggedOnly]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  async function handleStatusChange(tipId: string, newStatus: TipStatus) {
    setActionLoadingId(tipId);
    try {
      const res = await fetch(`/api/tips/${tipId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(`Failed to update tip: ${data.error || res.status}`);
        return;
      }

      // Re-fetch queue and notify parent
      await fetchQueue();
      onQueueUpdated?.();
    } catch (err) {
      alert(`Error: ${err instanceof Error ? err.message : "Network error"}`);
    } finally {
      setActionLoadingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Moderation Controls / Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-amber">
            STATUS:
          </span>
          {(["pending", "all", "approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs transition-colors ${
                statusFilter === s
                  ? "bg-amber text-black font-bold"
                  : "text-muted hover:text-foreground hover:bg-card-hover"
              }`}
            >
              {capitalize(s)}
            </button>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-2 font-mono text-xs text-muted hover:text-foreground">
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(e) => setFlaggedOnly(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-border accent-amber"
          />
          Flagged Only (⚡/⚠️)
        </label>
      </div>

      {/* Queue Items or Status */}
      {loading ? (
        <div className="flex flex-col items-center gap-3 py-16">
          <div className="flex gap-1.5">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber" style={{ animationDelay: "0ms" }} />
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber" style={{ animationDelay: "150ms" }} />
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber" style={{ animationDelay: "300ms" }} />
          </div>
          <p className="font-mono text-xs text-muted">Checking moderation queue...</p>
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-900 bg-red-950/30 p-6 text-center">
          <p className="font-mono text-xs font-bold uppercase text-red-400">Queue Error</p>
          <p className="text-sm text-red-300/80">{error}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-border border-dashed p-12 text-center">
          <p className="mb-1 text-2xl">✨</p>
          <p className="font-mono text-xs font-bold uppercase text-muted">Queue is clear</p>
          <p className="mt-1 text-sm text-secondary">
            No tips match the current filter ({statusFilter}).
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="font-mono text-[11px] text-muted">
            {items.length} item{items.length !== 1 ? "s" : ""} in moderation queue
          </p>

          {items.map(({ tip, moderation }) => {
            const isProcessing = actionLoadingId === tip.id;
            const scorePercent = moderation ? Math.round(moderation.similarity_score * 100) : 0;
            const isFlagged = moderation?.duplicate || moderation?.conflict;

            return (
              <div
                key={tip.id}
                className={`rounded-lg border bg-card p-4 transition-all ${
                  isFlagged
                    ? "border-amber-dim/80 shadow-[0_0_15px_rgba(245,158,11,0.05)]"
                    : "border-border"
                }`}
              >
                {/* Header Row */}
                <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl leading-none">{CATEGORY_EMOJI[tip.category]}</span>
                    <div>
                      <h3 className="text-base font-semibold leading-tight text-foreground">
                        {tip.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span className="rounded border border-amber-dim bg-amber-dim/30 px-1.5 py-0.5 text-amber-light">
                          {capitalize(tip.category)}
                        </span>
                        <span className={`rounded px-1.5 py-0.5 ${STATUS_STYLES[tip.status]}`}>
                          {tip.status}
                        </span>
                        {tip.location && <span className="text-muted">📍 {tip.location}</span>}
                        <span className="text-muted">{relativeTime(tip.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions for Pending or Re-review */}
                  <div className="flex items-center gap-2">
                    {tip.status !== "approved" && (
                      <button
                        onClick={() => handleStatusChange(tip.id, "approved")}
                        disabled={isProcessing}
                        className="cursor-pointer rounded bg-green-950 border border-green-700 px-3 py-1 font-mono text-xs font-bold text-green-400 transition-colors hover:bg-green-900 disabled:opacity-50"
                      >
                        {isProcessing ? "..." : "✓ Approve"}
                      </button>
                    )}
                    {tip.status !== "rejected" && (
                      <button
                        onClick={() => handleStatusChange(tip.id, "rejected")}
                        disabled={isProcessing}
                        className="cursor-pointer rounded bg-red-950 border border-red-800 px-3 py-1 font-mono text-xs font-bold text-red-400 transition-colors hover:bg-red-900 disabled:opacity-50"
                      >
                        {isProcessing ? "..." : "✕ Reject"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Content */}
                <p className="mb-3 text-sm leading-relaxed text-secondary border-t border-border/50 pt-2">
                  {tip.content}
                </p>

                {/* AI Moderation Verdict Box */}
                <div className="rounded border border-border bg-background/60 p-3 font-mono text-xs">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-muted flex items-center gap-1.5">
                      🤖 AI MODERATION VERDICT
                    </span>

                    {/* Flags */}
                    <div className="flex items-center gap-1.5 text-[10px]">
                      {moderation ? (
                        <>
                          {moderation.duplicate && (
                            <span className="rounded bg-red-950 border border-red-700 px-1.5 py-0.5 text-red-400 font-bold">
                              ⚠️ DUPLICATE
                            </span>
                          )}
                          {moderation.conflict && (
                            <span className="rounded bg-amber-950 border border-amber-600 px-1.5 py-0.5 text-amber-300 font-bold">
                              ⚡ CONFLICT
                            </span>
                          )}
                          {!moderation.duplicate && !moderation.conflict && (
                            <span className="rounded bg-green-950/60 border border-green-800 px-1.5 py-0.5 text-green-400">
                              ✓ CLEAR
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="rounded bg-zinc-900 border border-zinc-700 px-1.5 py-0.5 text-zinc-400">
                          NOT ANALYSED
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Similarity Score bar */}
                  {moderation && (
                    <div className="mb-2">
                      <div className="mb-1 flex justify-between text-[10px] text-muted">
                        <span>Similarity Score</span>
                        <span className={scorePercent > 70 ? "text-red-400 font-bold" : "text-amber"}>
                          {scorePercent}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            scorePercent > 70
                              ? "bg-red-500"
                              : scorePercent > 40
                              ? "bg-amber"
                              : "bg-green-500"
                          }`}
                          style={{ width: `${Math.min(100, Math.max(5, scorePercent))}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Reason Text */}
                  <p className="text-[11px] leading-relaxed text-zinc-300">
                    <span className="text-muted">Reason: </span>
                    {moderation?.reason || "First tip in category or no previous tip to compare against."}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
