"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { TipWithAuthor as Tip } from "@/types/database";
import {
  CATEGORY_COLOR,
  CATEGORY_EMOJI,
  capitalize,
  readTime,
  relativeTime,
  tint,
} from "@/lib/utils";
import { useScrollLock } from "@/lib/hooks";
import { useToast } from "./toast";
import { VoteButtons } from "./vote-buttons";
import { AuthorBadge } from "./author-badge";

interface TipModalProps {
  tip: Tip | null;
  onClose: () => void;
}

// One shared spring so the morph, backdrop and lightbox all feel like the same
// physical system rather than three unrelated easings.
const SPRING = { type: "spring" as const, damping: 26, stiffness: 280 };

const STATUS_CHIP = {
  pending: { className: "bg-purple/15 text-purple-light", label: "In review" },
  approved: { className: "bg-green/15 text-green", label: "✓ Verified" },
  rejected: { className: "bg-red/15 text-red-light", label: "Rejected" },
  removed: { className: "bg-surface-3 text-muted", label: "Taken down" },
} as const;

export function TipModal({ tip, onClose }: TipModalProps) {
  // Tracks WHICH tip the lightbox is open for, so opening a different tip
  // implicitly closes it — no reset effect needed.
  const [lightboxFor, setLightboxFor] = useState<string | null>(null);
  const toast = useToast();

  const lightbox = Boolean(tip) && lightboxFor === tip?.id;

  useScrollLock(Boolean(tip));

  // Escape closes the lightbox first, then the modal — one layer per press.
  useEffect(() => {
    if (!tip) return;

    function handleKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      // Escape peels one layer at a time: lightbox first, then the modal.
      // Decided from the current value, NOT inside a setState updater — calling
      // the parent's onClose() from an updater runs during render and React
      // errors with "Cannot update a component while rendering a different one".
      if (lightboxFor) setLightboxFor(null);
      else onClose();
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [tip, onClose, lightboxFor]);

  async function copyLink() {
    if (!tip) return;
    const url = `${window.location.origin}${window.location.pathname}?tip=${tip.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ tone: "success", title: "Link copied", detail: url });
    } catch {
      toast({
        tone: "error",
        title: "Couldn't copy link",
        detail: "Your browser blocked clipboard access.",
      });
    }
  }

  return (
    <AnimatePresence>
      {tip && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.button
            aria-label="Close"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Panel — morphs out of the card via the shared layoutId */}
          <motion.div
            layoutId={`tip-${tip.id}`}
            transition={SPRING}
            className="glass relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-b-none rounded-t-3xl sm:rounded-3xl"
            style={{ background: "var(--elevated)" }}
            role="dialog"
            aria-modal="true"
            aria-label={tip.title}
          >
            {/* Category glow bleeding in from the top */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-40 opacity-60"
              style={{
                background: `radial-gradient(ellipse 60% 100% at 50% 0%, ${tint(CATEGORY_COLOR[tip.category], 20)}, transparent)`,
              }}
            />
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-px"
              style={{
                background: `linear-gradient(90deg, transparent, ${CATEGORY_COLOR[tip.category]}, transparent)`,
              }}
            />

            {/* Drag affordance on mobile */}
            <div className="relative mx-auto mt-2.5 h-1 w-10 rounded-full bg-border-bright sm:hidden" />

            <div className="relative p-5 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-muted">
                  <span
                    className="chip"
                    style={{
                      color: CATEGORY_COLOR[tip.category],
                      background: `${tint(CATEGORY_COLOR[tip.category], 11)}`,
                    }}
                  >
                    {CATEGORY_EMOJI[tip.category]} {capitalize(tip.category)}
                  </span>
                  <span className={`chip ${STATUS_CHIP[tip.status].className}`}>
                    {STATUS_CHIP[tip.status].label}
                  </span>
                  {tip.location && <span>📍 {tip.location}</span>}
                  <span>
                    {relativeTime(tip.created_at)} · {readTime(tip.content)}
                  </span>
                </div>

                <button
                  onClick={onClose}
                  aria-label="Close tip"
                  className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border border-border bg-surface/70 text-muted transition-all hover:rotate-90 hover:border-border-bright hover:text-foreground"
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
                    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              <h2 className="mt-4 text-2xl font-black leading-tight tracking-tight sm:text-3xl">
                {tip.title}
              </h2>

              {/* Media */}
              {tip.media_url && (
                <div className="mt-5 overflow-hidden rounded-2xl border border-border">
                  {tip.media_type === "video" ? (
                    <video
                      src={tip.media_url}
                      controls
                      playsInline
                      className="max-h-[52vh] w-full bg-black"
                    />
                  ) : (
                    <button
                      onClick={() => setLightboxFor(tip.id)}
                      className="group relative block w-full cursor-zoom-in"
                      aria-label="View image full size"
                    >
                      {/* User-uploaded media of unknown dimensions — plain <img>
                          rather than next/image, which needs known remote hosts. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={tip.media_url}
                        alt=""
                        className="max-h-[52vh] w-full bg-black object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                      <span className="chip absolute bottom-3 right-3 bg-black/70 text-secondary opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
                        ⤢ Full size
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* If a moderator rejected or pulled this, say why. A tip
                  disappearing with no explanation is the behaviour this app
                  exists to replace. */}
              {tip.moderator_note && (
                <div className="mt-5 rounded-2xl border border-red/25 bg-red/[0.06] p-4">
                  <p className="eyebrow text-red-light">
                    {tip.status === "removed"
                      ? "↩ Taken down by a moderator"
                      : "✕ Rejected by a moderator"}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                    {tip.moderator_note}
                  </p>
                </div>
              )}

              <p className="mt-5 whitespace-pre-line text-base leading-relaxed text-foreground/85">
                {tip.content}
              </p>

              <div className="mt-6">
                <p className="eyebrow mb-2">Posted by</p>
                <AuthorBadge author={tip.author} variant="full" />
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border/70 pt-5">
                <VoteButtons tipId={tip.id} initialScore={tip.vote_score ?? 0} />
                <span className="text-xs text-muted">Was this useful?</span>

                <button onClick={copyLink} className="btn btn-sm btn-ghost ml-auto">
                  🔗 Copy link
                </button>
              </div>
            </div>
          </motion.div>

          {/* Full-size image lightbox, layered above the modal */}
          <AnimatePresence>
            {lightbox && tip.media_url && (
              <motion.div
                className="absolute inset-0 z-20 flex cursor-zoom-out items-center justify-center bg-black/95 p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLightboxFor(null)}
              >
                <motion.img
                  src={tip.media_url}
                  alt=""
                  className="max-h-full max-w-full rounded-lg object-contain"
                  initial={{ scale: 0.94, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.94, opacity: 0 }}
                  transition={SPRING}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
