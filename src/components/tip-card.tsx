"use client";

import { motion } from "framer-motion";
import type { TipWithAuthor as Tip } from "@/types/database";
import { CATEGORY_COLOR, CATEGORY_EMOJI, relativeTime } from "@/lib/utils";
import { useReveal, useTilt } from "@/lib/hooks";
import { VoteButtons } from "./vote-buttons";
import { AuthorBadge } from "./author-badge";

interface TipCardProps {
  tip: Tip;
  index?: number;
  onOpen: (tip: Tip) => void;
}

export function TipCard({ tip, index = 0, onOpen }: TipCardProps) {
  const revealRef = useReveal<HTMLDivElement>();
  const tiltRef = useTilt<HTMLDivElement>(3);
  const accent = CATEGORY_COLOR[tip.category];

  // Only surface status when it's something a reader should act on. "Approved"
  // is the default expectation, so badging it adds noise without information.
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
              className="absolute left-0 top-0 h-full w-[3px] origin-top scale-y-[0.4] transition-transform duration-300 group-hover:scale-y-100"
              style={{ background: `linear-gradient(180deg, ${accent}, transparent)` }}
            />

            <div className="relative flex gap-3 p-4">
              {/* Vote rail */}
              <div className="shrink-0 pt-0.5">
                <VoteButtons
                  tipId={tip.id}
                  initialScore={tip.vote_score ?? 0}
                  layout="column"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-base transition-transform duration-300 group-hover:scale-110"
                    style={{ background: `${accent}1a`, border: `1px solid ${accent}33` }}
                  >
                    {CATEGORY_EMOJI[tip.category]}
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-semibold leading-snug transition-colors group-hover:text-white">
                      {tip.title}
                    </h3>

                    {/* One quiet metadata line instead of six competing badges. */}
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 font-mono text-[10px] text-muted">
                      <span style={{ color: accent }}>{tip.category}</span>
                      <span>· <AuthorBadge author={tip.author} /></span>
                      {tip.location && <span>· 📍 {tip.location}</span>}
                      <span>· {relativeTime(tip.created_at)}</span>
                      {tip.media_url && (
                        <span>· {tip.media_type === "video" ? "🎬" : "📷"}</span>
                      )}
                      {showStatus && (
                        <span
                          className={
                            tip.status === "pending"
                              ? "text-purple-light"
                              : "text-red-light"
                          }
                        >
                          · {tip.status}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {tip.media_url && (
                  <div className="mt-3 overflow-hidden rounded-lg border border-border">
                    {tip.media_type === "video" ? (
                      <video
                        src={tip.media_url}
                        muted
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
                        className="h-40 w-full bg-black object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>
                )}

                <p className="mt-2.5 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-secondary">
                  {tip.content}
                </p>
              </div>
            </div>
          </article>
        </div>
      </motion.div>
    </div>
  );
}
