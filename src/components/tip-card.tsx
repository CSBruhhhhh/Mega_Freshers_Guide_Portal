"use client";

import { motion } from "framer-motion";
import type { TipWithAuthor as Tip } from "@/types/database";
import {
  CATEGORY_COLOR,
  CATEGORY_EMOJI,
  capitalize,
  relativeTime,
} from "@/lib/utils";
import { useReveal, useTilt } from "@/lib/hooks";
import { VoteButtons } from "./vote-buttons";
import { AuthorBadge } from "./author-badge";

interface TipCardProps {
  tip: Tip;
  index?: number;
  onOpen: (tip: Tip) => void;
}

/**
 * The tip is the product, so the card is built to make the CONTENT the most
 * prominent thing on the page: an 18px title and a 15px sans-serif body, with
 * metadata demoted to a quiet line above and attribution to a footer below.
 *
 * Earlier versions set nearly everything in 9–11px monospace, which gave the
 * page no hierarchy — the title read at the same weight as its timestamp.
 */
export function TipCard({ tip, index = 0, onOpen }: TipCardProps) {
  const revealRef = useReveal<HTMLDivElement>();
  const tiltRef = useTilt<HTMLDivElement>(3);
  const accent = CATEGORY_COLOR[tip.category];

  // "Approved" is the expected state, so badging it is noise. Only surface a
  // status the reader should act on.
  const showStatus = tip.status !== "approved";

  return (
    <div
      ref={revealRef}
      className="reveal"
      style={{ transitionDelay: `${Math.min(index, 6) * 70}ms` }}
    >
      <motion.div
        layoutId={`tip-${tip.id}`}
        transition={{ type: "spring", damping: 26, stiffness: 280 }}
      >
        <div ref={tiltRef} className="tilt">
          <article
            onClick={() => onOpen(tip)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen(tip);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={`Open tip: ${tip.title}`}
            className="panel panel-interactive spotlight group relative cursor-pointer overflow-hidden"
          >
            <span
              aria-hidden
              className="absolute left-0 top-0 h-full w-[3px] origin-top scale-y-[0.35] transition-transform duration-500 group-hover:scale-y-100"
              style={{ background: `linear-gradient(180deg, ${accent}, transparent)` }}
            />

            <div className="relative flex gap-3 p-4 sm:gap-4 sm:p-5">
              <div className="shrink-0">
                <VoteButtons
                  tipId={tip.id}
                  initialScore={tip.vote_score ?? 0}
                  layout="column"
                />
              </div>

              <div className="min-w-0 flex-1">
                {/* Quiet context line — category, place, age */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
                  <span
                    className="inline-flex items-center gap-1 font-semibold"
                    style={{ color: accent }}
                  >
                    <span aria-hidden>{CATEGORY_EMOJI[tip.category]}</span>
                    {capitalize(tip.category)}
                  </span>
                  {tip.location && (
                    <>
                      <span aria-hidden className="text-muted/50">·</span>
                      <span>📍 {tip.location}</span>
                    </>
                  )}
                  <span aria-hidden className="text-muted/50">·</span>
                  <span>{relativeTime(tip.created_at)}</span>
                  {showStatus && (
                    <span
                      className={`chip ml-auto ${
                        tip.status === "pending"
                          ? "bg-purple/15 text-purple-light"
                          : "bg-red/15 text-red-light"
                      }`}
                    >
                      {tip.status === "pending" && (
                        <span className="h-1.5 w-1.5 animate-glow-pulse rounded-full bg-purple-light" />
                      )}
                      {tip.status === "pending" ? "In review" : capitalize(tip.status)}
                    </span>
                  )}
                </div>

                {/* The title is the hero */}
                <h3 className="mt-2 text-lg font-bold leading-snug tracking-tight text-foreground transition-colors duration-300 group-hover:text-white">
                  {tip.title}
                </h3>

                {tip.media_url && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-border">
                    {tip.media_type === "video" ? (
                      <video
                        src={tip.media_url}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-48 w-full bg-black object-cover"
                      />
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={tip.media_url}
                        alt=""
                        loading="lazy"
                        className="h-48 w-full bg-black object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                    )}
                  </div>
                )}

                <p className="mt-2 line-clamp-3 whitespace-pre-line text-md text-secondary">
                  {tip.content}
                </p>

                {/* Attribution footer */}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/50 pt-3 text-[12px] text-muted">
                  <AuthorBadge author={tip.author} />
                  <span className="shrink-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    Read more →
                  </span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </motion.div>
    </div>
  );
}
