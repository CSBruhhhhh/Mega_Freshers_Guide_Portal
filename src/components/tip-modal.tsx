"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { TipWithAuthor as Tip } from "@/types/database";
import {
  CATEGORY_COLOR,
  CATEGORY_EMOJI,
  STATUS_STYLES,
  readTime,
  relativeTime,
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
      setLightboxFor((openFor) => {
        // Escape peels one layer at a time: lightbox first, then the modal.
        if (openFor) return null;
        onClose();
        return null;
      });
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [tip, onClose]);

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
            className="glass relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl sm:rounded-2xl"
            role="dialog"
            aria-modal="true"
            aria-label={tip.title}
          >
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-px"
              style={{
                background: `linear-gradient(90deg, transparent, ${CATEGORY_COLOR[tip.category]}, transparent)`,
              }}
            />

            {/* Drag affordance on mobile */}
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border sm:hidden" />

            <div className="p-5 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl"
                    style={{
                      background: `${CATEGORY_COLOR[tip.category]}1a`,
                      border: `1px solid ${CATEGORY_COLOR[tip.category]}38`,
                    }}
                  >
                    {CATEGORY_EMOJI[tip.category]}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-xl font-bold leading-tight">{tip.title}</h2>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] uppercase tracking-wider">
                      <span
                        className="rounded px-1.5 py-0.5 font-bold"
                        style={{
                          color: CATEGORY_COLOR[tip.category],
                          background: `${CATEGORY_COLOR[tip.category]}14`,
                        }}
                      >
                        {tip.category}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 ${STATUS_STYLES[tip.status]}`}
                      >
                        {tip.status}
                      </span>
                      {tip.location && (
                        <span className="text-muted">📍 {tip.location}</span>
                      )}
                      <span className="text-muted">
                        {relativeTime(tip.created_at)} · {readTime(tip.content)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={onClose}
                  aria-label="Close tip"
                  className="shrink-0 cursor-pointer rounded-md border border-border px-2 py-1 font-mono text-xs text-muted transition-colors hover:border-border-bright hover:text-foreground"
                >
                  ✕
                </button>
              </div>

              {/* Media */}
              {tip.media_url && (
                <div className="mt-5 overflow-hidden rounded-xl border border-border">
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
                      className="group block w-full cursor-zoom-in"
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
                    </button>
                  )}
                </div>
              )}

              {/* If a moderator rejected or pulled this, say why. A tip
                  disappearing with no explanation is the behaviour this app
                  exists to replace. */}
              {tip.moderator_note && (
                <div className="mt-5 rounded-xl border border-border bg-surface-2/60 p-3.5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                    {tip.status === "removed"
                      ? "↩ Taken down by a moderator"
                      : "✕ Rejected by a moderator"}
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-secondary">
                    {tip.moderator_note}
                  </p>
                </div>
              )}

              <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed text-secondary">
                {tip.content}
              </p>

              <div className="mt-5">
                <AuthorBadge author={tip.author} variant="full" />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                <VoteButtons tipId={tip.id} initialScore={tip.vote_score ?? 0} />

                <button
                  onClick={copyLink}
                  className="chamfer cursor-pointer border border-border bg-surface/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-secondary transition-all hover:border-border-bright hover:text-foreground active:scale-95"
                >
                  🔗 Copy link
                </button>
                <span className="ml-auto font-mono text-[10px] text-muted">
                  id: {tip.id.slice(0, 8)}
                </span>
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
                  className="max-h-full max-w-full object-contain"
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
