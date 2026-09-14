"use client";

import { useEffect, useState } from "react";
import type { ModerationQueueItem } from "@/app/api/moderation/route";
import type { TipStatus } from "@/types/database";
import {
  CATEGORY_EMOJI,
  CATEGORY_COLOR,
  STATUS_STYLES,
  STATUS_DOT,
  relativeTime,
  capitalize,
} from "@/lib/utils";

interface ModerationQueueProps {
  onQueueUpdated?: () => void;
}

type QueueResult = {
  key: string;
  items: ModerationQueueItem[];
  error: string | null;
};

export function ModerationQueue({ onQueueUpdated }: ModerationQueueProps) {
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  // Which tip has its reason box open, and what's typed in it. Rejecting or
  // taking down without a reason is exactly the opacity this app exists to fix.
  const [reasonFor, setReasonFor] = useState<{
    tipId: string;
    status: "rejected" | "removed";
  } | null>(null);
  const [reasonText, setReasonText] = useState("");
  const [result, setResult] = useState<QueueResult | null>(null);

  // Identifies the fetch the UI currently wants. `loading` is derived from it,
  // so no setState runs synchronously inside the effect (cascading renders).
  const requestKey = `${statusFilter}#${flaggedOnly}#${reloadCount}`;

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const params = new URLSearchParams();
        params.set("status", statusFilter);
        if (flaggedOnly) params.set("flagged", "true");

        const res = await fetch(`/api/moderation?${params.toString()}`);
        const data = await res.json();
        if (cancelled) return;

        setResult(
          res.ok
            ? { key: requestKey, items: data.items, error: null }
            : {
                key: requestKey,
                items: [],
                error: data.error || `HTTP ${res.status}`,
              },
        );
      } catch (err) {
        if (cancelled) return;
        setResult({
          key: requestKey,
          items: [],
          error:
            err instanceof Error ? err.message : "Failed to load moderation queue",
        });
      }
    })();

    // Drop an in-flight response if the filter changes before it lands.
    return () => {
      cancelled = true;
    };
  }, [statusFilter, flaggedOnly, requestKey]);

  const loading = result?.key !== requestKey;
  const items = loading ? [] : result.items;
  const error = loading ? null : result.error;

  async function handleStatusChange(
    tipId: string,
    newStatus: TipStatus,
    note?: string,
  ) {
    setActionLoadingId(tipId);
    try {
      const res = await fetch(`/api/tips/${tipId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, note }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(`Failed to update tip: ${data.error || res.status}`);
        return;
      }

      // Bumping the token re-runs the effect above, refreshing the queue.
      setReasonFor(null);
      setReasonText("");
      setReloadCount((n) => n + 1);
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
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-purple-light">
            FILTER:
          </span>
          {(["pending", "all", "approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`chamfer cursor-pointer px-2.5 py-1 font-mono text-[11px] transition-all active:scale-95 ${
                statusFilter === s
                  ? "bg-purple font-bold text-black shadow-[0_0_15px_-3px_var(--purple)]"
                  : "bg-surface text-muted hover:text-foreground hover:bg-surface-2"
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
            className="h-3.5 w-3.5 rounded border-border accent-purple"
          />
          Flagged Only (⚡/⚠️)
        </label>
      </div>

      {/* Queue Items or Status */}
      {loading ? (
        <div className="flex flex-col items-center gap-3 py-16">
          <div className="flex gap-1.5">
            <span className="h-2 w-2 animate-pulse rounded-full bg-purple" style={{ animationDelay: "0ms" }} />
            <span className="h-2 w-2 animate-pulse rounded-full bg-blue" style={{ animationDelay: "150ms" }} />
            <span className="h-2 w-2 animate-pulse rounded-full bg-cyan" style={{ animationDelay: "300ms" }} />
          </div>
          <p className="font-mono text-xs text-muted">Checking moderation queue...</p>
        </div>
      ) : error ? (
        <div className="panel rounded-xl border-red-dark/60 bg-red-dim/30 p-6 text-center">
          <p className="font-mono text-xs font-bold uppercase text-red-light">Queue Error</p>
          <p className="text-sm text-red-light/80">{error}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="panel rounded-xl border-dashed p-12 text-center">
          <p className="mb-1 text-2xl">✨</p>
          <p className="font-mono text-xs font-bold uppercase text-muted">Queue is clear</p>
          <p className="mt-1 text-sm text-secondary">
            No tips match the current filter ({statusFilter}).
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
            {items.length} item{items.length !== 1 ? "s" : ""} in moderation queue
          </p>

          {items.map(({ tip, moderation }) => {
            const isProcessing = actionLoadingId === tip.id;
            const scorePercent = moderation ? Math.round(moderation.similarity_score * 100) : 0;
            const isFlagged = moderation?.duplicate || moderation?.conflict;
            const catColor = CATEGORY_COLOR[tip.category] ?? "#b14aff";

            return (
              <div
                key={tip.id}
                className={`panel hud p-4 transition-all ${
                  isFlagged
                    ? "border-red-dark/60 shadow-[0_0_24px_-10px_rgba(255,59,92,0.25)]"
                    : "border-border"
                }`}
              >
                {/* Header Row */}
                <div className="mb-2.5 flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="text-xl leading-none">{CATEGORY_EMOJI[tip.category]}</span>
                    <div>
                      <h3 className="text-base font-semibold leading-tight text-foreground">
                        {tip.title}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[10px]">
                        {/* Category badge */}
                        <span
                          className="rounded border px-1.5 py-0.5"
                          style={{
                            borderColor: `${catColor}66`,
                            backgroundColor: `${catColor}18`,
                            color: catColor,
                          }}
                        >
                          {capitalize(tip.category)}
                        </span>

                        {/* Status badge */}
                        <span
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 ${STATUS_STYLES[tip.status]}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[tip.status]}`}
                          />
                          {tip.status}
                        </span>

                        {tip.location && (
                          <span className="text-muted">📍 {tip.location}</span>
                        )}
                        <span className="text-muted">{relativeTime(tip.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Approve / reject / take down */}
                  <div className="flex items-center gap-2">
                    {tip.status !== "approved" && (
                      <button
                        onClick={() => handleStatusChange(tip.id, "approved")}
                        disabled={isProcessing}
                        className="chamfer cursor-pointer border border-green/60 bg-green-dim px-3 py-1 font-mono text-xs font-bold text-green transition-all hover:bg-green/20 active:scale-95 disabled:opacity-50"
                      >
                        {isProcessing ? "..." : "✓ Approve"}
                      </button>
                    )}

                    {/* Never-published tips get "reject"; live ones get
                        "take down", which is a different thing and recorded
                        separately so retractions stay auditable. */}
                    {tip.status === "approved" ? (
                      <button
                        onClick={() => {
                          setReasonFor({ tipId: tip.id, status: "removed" });
                          setReasonText("");
                        }}
                        disabled={isProcessing}
                        className="chamfer cursor-pointer border border-border bg-surface-2 px-3 py-1 font-mono text-xs font-bold text-muted transition-all hover:text-foreground active:scale-95 disabled:opacity-50"
                      >
                        ↩ Take down
                      </button>
                    ) : (
                      tip.status !== "rejected" && (
                        <button
                          onClick={() => {
                            setReasonFor({ tipId: tip.id, status: "rejected" });
                            setReasonText("");
                          }}
                          disabled={isProcessing}
                          className="chamfer cursor-pointer border border-red-dark/60 bg-red-dim px-3 py-1 font-mono text-xs font-bold text-red-light transition-all hover:bg-red/20 active:scale-95 disabled:opacity-50"
                        >
                          ✕ Reject
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Reason box — required before a reject or take-down lands */}
                {reasonFor?.tipId === tip.id && (
                  <div className="animate-scale-in mb-3 rounded-lg border border-border bg-surface-2/60 p-3">
                    <label
                      htmlFor={`reason-${tip.id}`}
                      className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-muted"
                    >
                      {reasonFor.status === "removed"
                        ? "Why is this being taken down?"
                        : "Why is this being rejected?"}
                    </label>

                    <textarea
                      id={`reason-${tip.id}`}
                      value={reasonText}
                      onChange={(e) => setReasonText(e.target.value)}
                      rows={2}
                      maxLength={500}
                      autoFocus
                      placeholder={
                        reasonFor.status === "removed"
                          ? "e.g. The night canteen changed hours this semester, so this is now wrong."
                          : "e.g. Duplicate of an existing tip about the same dhaba."
                      }
                      className="w-full resize-y text-[13px]"
                    />

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[10px] ${
                          reasonText.trim().length < 8
                            ? "text-muted"
                            : "text-green"
                        }`}
                      >
                        {reasonText.trim().length < 8
                          ? `${8 - reasonText.trim().length} more characters needed`
                          : "✓ reason will be shown to the poster"}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setReasonFor(null);
                            setReasonText("");
                          }}
                          className="chamfer cursor-pointer border border-border px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:text-foreground active:scale-95"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() =>
                            handleStatusChange(
                              tip.id,
                              reasonFor.status,
                              reasonText.trim(),
                            )
                          }
                          disabled={isProcessing || reasonText.trim().length < 8}
                          className="chamfer cursor-pointer border border-red-dark/60 bg-red-dim px-3 py-1 font-mono text-[11px] font-bold text-red-light transition-all hover:bg-red/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {isProcessing
                            ? "…"
                            : reasonFor.status === "removed"
                              ? "Confirm take-down"
                              : "Confirm reject"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* An existing moderator note, so the decision stays visible */}
                {tip.moderator_note && reasonFor?.tipId !== tip.id && (
                  <div className="mb-3 rounded-lg border border-border bg-surface-2/40 p-2.5">
                    <p className="font-mono text-[9px] uppercase tracking-widest text-muted">
                      Moderator reason
                      {tip.moderated_at
                        ? ` · ${relativeTime(tip.moderated_at)}`
                        : ""}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-secondary">
                      {tip.moderator_note}
                    </p>
                  </div>
                )}

                {/* Content */}
                <p className="mb-3 border-t border-border/50 pt-2.5 text-sm leading-relaxed text-secondary">
                  {tip.content}
                </p>

                {/* AI Moderation Verdict Box */}
                <div className="rounded-lg border border-border bg-surface/80 p-3 font-mono text-xs">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-muted">
                      <span className="text-purple">🤖</span> AI MODERATION VERDICT
                    </span>

                    {/* Flags */}
                    <div className="flex items-center gap-1.5 text-[10px]">
                      {moderation ? (
                        <>
                          {moderation.duplicate && (
                            <span className="rounded border border-red-dark/60 bg-red-dim px-1.5 py-0.5 font-bold text-red-light">
                              ⚠️ DUPLICATE
                            </span>
                          )}
                          {moderation.conflict && (
                            <span className="rounded border border-purple-dark/60 bg-purple-dim px-1.5 py-0.5 font-bold text-purple-light">
                              ⚡ CONFLICT
                            </span>
                          )}
                          {!moderation.duplicate && !moderation.conflict && (
                            <span className="rounded border border-green/40 bg-green-dim px-1.5 py-0.5 text-green">
                              ✓ CLEAR
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 text-muted">
                          NOT ANALYSED
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Similarity Score bar */}
                  {moderation && (
                    <div className="mb-2.5">
                      <div className="mb-1 flex justify-between text-[10px] text-muted">
                        <span>Similarity Score</span>
                        <span
                          className={
                            scorePercent > 70
                              ? "font-bold text-red-light"
                              : "text-purple-light"
                          }
                        >
                          {scorePercent}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                        <div
                          className={`h-full transition-all ${
                            scorePercent > 70
                              ? "bg-red"
                              : scorePercent > 40
                              ? "bg-purple"
                              : "bg-cyan"
                          }`}
                          style={{ width: `${Math.min(100, Math.max(5, scorePercent))}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Reason Text */}
                  <p className="text-[11px] leading-relaxed text-secondary">
                    <span className="text-muted">Reason: </span>
                    {moderation?.reason ||
                      "First tip in category or no previous tip to compare against."}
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
