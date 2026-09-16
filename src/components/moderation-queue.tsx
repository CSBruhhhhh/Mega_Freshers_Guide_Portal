"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ModerationQueueItem } from "@/app/api/moderation/route";
import type { TipStatus } from "@/types/database";
import {
  CATEGORY_EMOJI,
  CATEGORY_COLOR,
  relativeTime,
  capitalize,
} from "@/lib/utils";
import { Segmented } from "./segmented";
import { useToast } from "./toast";

interface ModerationQueueProps {
  onQueueUpdated?: () => void;
}

type Filter = "pending" | "approved" | "rejected" | "removed" | "all";

type QueueResult = {
  key: string;
  items: ModerationQueueItem[];
  error: string | null;
};

/**
 * One-click starting points for the required reason. They fill the box rather
 * than submitting, so a moderator can still add specifics — a canned reason
 * with no detail is barely better than no reason.
 */
const QUICK_REASONS: Record<"rejected" | "removed", string[]> = {
  rejected: [
    "Duplicate of an existing tip.",
    "Contradicts an approved tip without a source.",
    "Too vague to act on — add where, when or how much.",
    "Not about campus life.",
  ],
  removed: [
    "No longer accurate this semester.",
    "Superseded by a newer, more detailed tip.",
    "Reported as wrong by several students.",
  ],
};

const MIN_REASON = 8;

function isFlagged(item: ModerationQueueItem) {
  return Boolean(item.moderation?.duplicate || item.moderation?.conflict);
}

const STATUS_CHIP: Record<TipStatus, string> = {
  pending: "bg-purple/15 text-purple-light",
  approved: "bg-green/15 text-green",
  rejected: "bg-red/15 text-red-light",
  removed: "bg-surface-3 text-muted",
};

/** Animated ring — the similarity score is the single most useful number here. */
function SimilarityRing({ percent }: { percent: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const color =
    percent > 70 ? "var(--red)" : percent > 40 ? "var(--purple)" : "var(--cyan)";

  return (
    <div className="relative grid h-[68px] w-[68px] shrink-0 place-items-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={radius} fill="none" strokeWidth="5" style={{ stroke: "var(--surface-3)" }} />
        <motion.circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - percent / 100) }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          // stroke via style: `color` is a CSS variable, which SVG
          // presentation attributes don't resolve.
          style={{ stroke: color, filter: `drop-shadow(0 0 6px ${color})` }}
        />
      </svg>
      <span className="text-sm font-bold tabular-nums" style={{ color }}>
        {percent}%
      </span>
    </div>
  );
}

function QueueSkeleton() {
  return (
    <div className="panel grid overflow-hidden lg:grid-cols-[1fr_300px]">
      <div className="space-y-3 p-5">
        <div className="skeleton h-3 w-40" />
        <div className="skeleton h-5 w-2/3" />
        <div className="skeleton h-3.5 w-full" />
        <div className="skeleton h-3.5 w-4/5" />
      </div>
      <div className="flex items-center gap-4 border-t border-border/60 p-5 lg:border-l lg:border-t-0">
        <div className="skeleton h-16 w-16 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3 w-20" />
          <div className="skeleton h-3 w-full" />
        </div>
      </div>
    </div>
  );
}

export function ModerationQueue({ onQueueUpdated }: ModerationQueueProps) {
  const [filter, setFilter] = useState<Filter>("pending");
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
  const toast = useToast();

  // Everything is fetched once and filtered here, so every tab can show a
  // live count and switching tabs is instant. Fine at proof-of-concept scale.
  const requestKey = `all#${reloadCount}`;

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(`/api/moderation?status=all`);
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

    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  // First load shows skeletons; a refresh after an action keeps the old list
  // on screen so cards animate out instead of the whole queue blinking.
  const firstLoad = result === null;
  const allItems = useMemo(() => result?.items ?? [], [result]);
  const error = result?.error ?? null;

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, rejected: 0, removed: 0, all: 0, flagged: 0 };
    for (const item of allItems) {
      c[item.tip.status] += 1;
      c.all += 1;
      if (item.tip.status === "pending" && isFlagged(item)) c.flagged += 1;
    }
    return c;
  }, [allItems]);

  const items = useMemo(
    () =>
      allItems.filter(
        (i) =>
          (filter === "all" || i.tip.status === filter) &&
          (!flaggedOnly || isFlagged(i)),
      ),
    [allItems, filter, flaggedOnly],
  );

  function openReason(tipId: string, status: "rejected" | "removed") {
    setReasonFor({ tipId, status });
    setReasonText("");
  }

  async function handleStatusChange(
    tipId: string,
    title: string,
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
        toast({
          tone: "error",
          title: "Couldn't update tip",
          detail: data.error || `HTTP ${res.status}`,
        });
        return;
      }

      toast({
        tone: newStatus === "approved" ? "success" : "info",
        title:
          newStatus === "approved"
            ? "Approved — now live"
            : newStatus === "removed"
              ? "Taken down"
              : "Rejected",
        detail: title,
      });

      setReasonFor(null);
      setReasonText("");
      setReloadCount((n) => n + 1);
      onQueueUpdated?.();
    } catch (err) {
      toast({
        tone: "error",
        title: "Couldn't update tip",
        detail: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setActionLoadingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* ── Toolbar ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <Segmented
            id="queue-filter"
            ariaLabel="Filter by status"
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "pending", label: "Pending", count: counts.pending },
              { value: "approved", label: "Approved", count: counts.approved, tone: "var(--green)" },
              { value: "rejected", label: "Rejected", count: counts.rejected, tone: "var(--red)" },
              { value: "removed", label: "Taken down", count: counts.removed, tone: "var(--text-muted)" },
              { value: "all", label: "All", count: counts.all, tone: "var(--blue)" },
            ]}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFlaggedOnly((v) => !v)}
            aria-pressed={flaggedOnly}
            className={`btn btn-sm ${flaggedOnly ? "btn-danger" : "btn-ghost"}`}
            title="Only tips the AI marked as a duplicate or conflict"
          >
            ⚡ Flagged by AI
            {counts.flagged > 0 && (
              <span className="rounded-full bg-red px-1.5 text-2xs font-bold text-on-color">
                {counts.flagged}
              </span>
            )}
          </button>
          <button
            onClick={() => setReloadCount((n) => n + 1)}
            className="btn btn-sm btn-ghost"
            aria-label="Refresh queue"
            title="Refresh"
          >
            ↻
          </button>
        </div>
      </div>

      {/* ── Body ── */}
      {firstLoad ? (
        <div className="space-y-3">
          <QueueSkeleton />
          <QueueSkeleton />
        </div>
      ) : error ? (
        <div className="panel border-red/40 p-8 text-center">
          <p className="text-lg font-bold text-red-light">Couldn&apos;t load the queue</p>
          <p className="mt-1 text-sm text-secondary">{error}</p>
          <button
            onClick={() => setReloadCount((n) => n + 1)}
            className="btn btn-ghost mt-4"
          >
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="panel relative overflow-hidden px-6 py-16 text-center">
          <span
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-8 h-32 w-56 -translate-x-1/2 rounded-full bg-green/10 blur-3xl"
          />
          <div className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-green/30 bg-green/10 text-2xl">
            {filter === "pending" ? "✓" : "∅"}
          </div>
          <p className="relative mt-4 text-lg font-bold">
            {filter === "pending" ? "Inbox zero" : "Nothing here"}
          </p>
          <p className="relative mt-1 text-sm text-secondary">
            {filter === "pending"
              ? "Every submitted tip has been reviewed. Nice."
              : `No ${filter === "all" ? "" : filter === "removed" ? "taken-down " : `${filter} `}tips${flaggedOnly ? " flagged by the AI" : ""}.`}
          </p>
        </div>
      ) : (
        <motion.div layout className="space-y-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {items.map(({ tip, moderation }) => {
              const isProcessing = actionLoadingId === tip.id;
              const scorePercent = moderation
                ? Math.round(moderation.similarity_score * 100)
                : 0;
              const flagged = Boolean(moderation?.duplicate || moderation?.conflict);
              const accent = CATEGORY_COLOR[tip.category] ?? "#b14aff";
              const composing = reasonFor?.tipId === tip.id;
              const verdictColor = moderation?.duplicate
                ? "var(--red)"
                : moderation?.conflict
                  ? "var(--purple)"
                  : moderation
                    ? "var(--green)"
                    : "var(--border-bright)";

              return (
                <motion.article
                  key={tip.id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.2 } }}
                  transition={{ type: "spring", damping: 28, stiffness: 300 }}
                  className="panel relative overflow-hidden"
                  style={
                    flagged
                      ? { boxShadow: `0 0 0 1px color-mix(in srgb, ${verdictColor} 35%, transparent), 0 12px 40px -24px ${verdictColor}` }
                      : undefined
                  }
                >
                  {/* Verdict-coloured hairline: red duplicate, purple conflict, green clear */}
                  <span
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-px"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${verdictColor}, transparent)`,
                    }}
                  />

                  <div className="grid lg:grid-cols-[1fr_300px]">
                    {/* ── The tip ── */}
                    <div className="min-w-0 p-5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        <span className="font-semibold" style={{ color: accent }}>
                          {CATEGORY_EMOJI[tip.category]} {capitalize(tip.category)}
                        </span>
                        {tip.location && (
                          <>
                            <span aria-hidden className="text-muted/50">·</span>
                            <span>📍 {tip.location}</span>
                          </>
                        )}
                        <span aria-hidden className="text-muted/50">·</span>
                        <span>{relativeTime(tip.created_at)}</span>
                        <span className={`chip ml-auto ${STATUS_CHIP[tip.status]}`}>
                          {tip.status === "removed" ? "Taken down" : capitalize(tip.status)}
                        </span>
                      </div>

                      <h3 className="mt-2 text-lg font-bold leading-snug tracking-tight">
                        {tip.title}
                      </h3>

                      <p className="mt-2 whitespace-pre-line text-md text-secondary">
                        {tip.content}
                      </p>

                      {tip.media_url && (
                        <div className="mt-3 w-full max-w-sm overflow-hidden rounded-xl border border-border">
                          {tip.media_type === "video" ? (
                            <video
                              src={tip.media_url}
                              controls
                              playsInline
                              preload="metadata"
                              className="h-40 w-full bg-black object-cover"
                            />
                          ) : (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={tip.media_url}
                              alt=""
                              loading="lazy"
                              className="h-40 w-full bg-black object-cover"
                            />
                          )}
                        </div>
                      )}

                      {tip.moderator_note && !composing && (
                        <div className="mt-4 rounded-xl border border-border bg-surface-2/50 px-3.5 py-2.5">
                          <p className="eyebrow">
                            Moderator reason
                            {tip.moderated_at ? ` · ${relativeTime(tip.moderated_at)}` : ""}
                          </p>
                          <p className="mt-1 text-[13px] leading-relaxed text-secondary">
                            {tip.moderator_note}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* ── The AI verdict ── */}
                    <div className="border-t border-border/60 bg-surface-2/25 p-5 lg:border-l lg:border-t-0">
                      <p className="eyebrow flex items-center gap-1.5">
                        <span aria-hidden>🤖</span> AI verdict
                      </p>

                      {moderation ? (
                        <>
                          <div className="mt-3 flex items-center gap-4">
                            <SimilarityRing percent={scorePercent} />
                            <div className="min-w-0 space-y-1.5">
                              <p className="text-2xs text-muted">Similarity to existing tips</p>
                              <div className="flex flex-wrap gap-1.5">
                                {moderation.duplicate && (
                                  <span className="chip bg-red/15 text-red-light">⚠ Duplicate</span>
                                )}
                                {moderation.conflict && (
                                  <span className="chip bg-purple/15 text-purple-light">⚡ Conflict</span>
                                )}
                                {!flagged && (
                                  <span className="chip bg-green/15 text-green">✓ Clear</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <p className="mt-3 text-[13px] leading-relaxed text-secondary">
                            {moderation.reason ||
                              "First tip in this category — nothing to compare against."}
                          </p>
                        </>
                      ) : (
                        <p className="mt-3 text-[13px] leading-relaxed text-muted">
                          Not analysed. The AI check was unavailable when this was
                          submitted, so review it by hand.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* ── Actions ── */}
                  <div className="border-t border-border/60 px-5 py-3">
                    <AnimatePresence initial={false} mode="wait">
                      {composing && reasonFor ? (
                        <motion.div
                          key="compose"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <label
                            htmlFor={`reason-${tip.id}`}
                            className="block pt-1 text-[13px] font-semibold"
                          >
                            {reasonFor.status === "removed"
                              ? "Why is this being taken down?"
                              : "Why is this being rejected?"}
                            <span className="ml-1.5 font-normal text-muted">
                              The poster will see this.
                            </span>
                          </label>

                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {QUICK_REASONS[reasonFor.status].map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setReasonText(r)}
                                className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs transition-colors ${
                                  reasonText === r
                                    ? "border-purple/60 bg-purple/15 text-purple-light"
                                    : "border-border bg-surface/60 text-secondary hover:border-border-bright hover:text-foreground"
                                }`}
                              >
                                {r}
                              </button>
                            ))}
                          </div>

                          <textarea
                            id={`reason-${tip.id}`}
                            value={reasonText}
                            onChange={(e) => setReasonText(e.target.value)}
                            rows={2}
                            maxLength={500}
                            autoFocus
                            placeholder="Pick a reason above or write your own — be specific."
                            className="mt-2 w-full resize-y text-sm"
                          />

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pb-1">
                            <span
                              className={`text-xs ${
                                reasonText.trim().length < MIN_REASON ? "text-muted" : "text-green"
                              }`}
                            >
                              {reasonText.trim().length < MIN_REASON
                                ? `${MIN_REASON - reasonText.trim().length} more characters needed`
                                : "✓ Ready to send"}
                            </span>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setReasonFor(null);
                                  setReasonText("");
                                }}
                                className="btn btn-sm btn-ghost"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() =>
                                  handleStatusChange(
                                    tip.id,
                                    tip.title,
                                    reasonFor.status,
                                    reasonText.trim(),
                                  )
                                }
                                disabled={isProcessing || reasonText.trim().length < MIN_REASON}
                                className="btn btn-sm btn-danger"
                              >
                                {isProcessing
                                  ? "Sending…"
                                  : reasonFor.status === "removed"
                                    ? "Confirm take-down"
                                    : "Confirm reject"}
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="actions"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex flex-wrap items-center justify-between gap-2"
                        >
                          <span className="font-mono text-2xs text-muted">
                            #{tip.id.slice(0, 8)}
                          </span>

                          <div className="flex items-center gap-2">
                            {/* Never-published tips get "reject"; live ones get
                                "take down", which is a different thing and recorded
                                separately so retractions stay auditable. */}
                            {tip.status === "approved" ? (
                              <button
                                onClick={() => openReason(tip.id, "removed")}
                                disabled={isProcessing}
                                className="btn btn-sm btn-ghost"
                              >
                                ↩ Take down
                              </button>
                            ) : (
                              tip.status !== "rejected" &&
                              tip.status !== "removed" && (
                                <button
                                  onClick={() => openReason(tip.id, "rejected")}
                                  disabled={isProcessing}
                                  className="btn btn-sm btn-danger"
                                >
                                  ✕ Reject
                                </button>
                              )
                            )}

                            {tip.status !== "approved" && (
                              <button
                                onClick={() =>
                                  handleStatusChange(tip.id, tip.title, "approved")
                                }
                                disabled={isProcessing}
                                className="btn btn-sm btn-success"
                              >
                                {isProcessing ? "Approving…" : "✓ Approve"}
                              </button>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
