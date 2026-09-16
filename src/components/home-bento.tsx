"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CATEGORIES, type Category, type TipWithAuthor as Tip } from "@/types/database";
import { CATEGORY_COLOR, CATEGORY_EMOJI, capitalize, relativeTime, tint } from "@/lib/utils";
import { JOURNEY } from "@/lib/journey";
import { GUIDE_STARTERS, openGuide } from "./guide-chat";

interface HomeBentoProps {
  tips: Tip[];
  loading: boolean;
  counts: Record<Category, number>;
  activeCategory: Category | null;
  onCategory: (category: Category | null) => void;
  onOpenTip: (tip: Tip) => void;
  onOpenMap: () => void;
  onPost: () => void;
}

// Shared tile chrome. Each tile is a real control (link or button), so the
// whole surface is the hit target rather than a small "→" inside it.
const TILE =
  "group relative overflow-hidden rounded-[22px] border border-border bg-surface text-left transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-border-bright hover:shadow-[0_18px_50px_-24px_rgba(177,74,255,0.55)]";

const rise = (i: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { type: "spring" as const, damping: 26, stiffness: 240, delay: 0.04 * i },
});

export function HomeBento({
  tips,
  loading,
  counts,
  activeCategory,
  onCategory,
  onOpenTip,
  onOpenMap,
  onPost,
}: HomeBentoProps) {
  const live = tips.filter((t) => t.status !== "removed");
  const approved = live.filter((t) => t.status === "approved");
  // "Top tip" is the best-voted VERIFIED tip; ties go to the newest.
  const top = [...approved].sort(
    (a, b) =>
      (b.vote_score ?? 0) - (a.vote_score ?? 0) ||
      Date.parse(b.created_at) - Date.parse(a.created_at),
  )[0];
  const covered = CATEGORIES.filter((c) => counts[c] > 0).length;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:auto-rows-[118px] lg:grid-cols-12">
      {/* ── Top tip ── */}
      <motion.div {...rise(0)} className="col-span-2 lg:col-span-7 lg:row-span-3">
        {loading ? (
          <div className="skeleton h-full min-h-[280px] w-full rounded-[22px]" />
        ) : top ? (
          <button
            onClick={() => onOpenTip(top)}
            className={`${TILE} flex h-full min-h-[280px] w-full cursor-pointer flex-col p-6 sm:p-8`}
            style={{ borderColor: `${tint(CATEGORY_COLOR[top.category], 33)}` }}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-30 blur-3xl transition-opacity duration-500 group-hover:opacity-45"
              style={{ background: CATEGORY_COLOR[top.category] }}
            />
            <span aria-hidden className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-purple/20 blur-3xl" />

            <span className="relative flex flex-wrap items-center gap-2 text-xs text-secondary">
              <span
                className="chip"
                style={{ color: CATEGORY_COLOR[top.category], background: `${tint(CATEGORY_COLOR[top.category], 15)}` }}
              >
                ★ Top tip · {capitalize(top.category)}
              </span>
              {top.location && <span>📍 {top.location}</span>}
              <span>{relativeTime(top.created_at)}</span>
            </span>

            <span className="relative mt-5 block max-w-xl text-3xl font-black leading-[1.05] tracking-tight sm:text-5xl">
              {top.title}
            </span>
            <span className="relative mt-3 line-clamp-3 block max-w-lg text-md text-secondary">
              {top.content}
            </span>

            <span className="relative mt-auto flex items-center justify-between gap-3 pt-6">
              <span className="chip bg-green/15 px-3 py-1 text-xs text-green">
                ▲ {top.vote_score ?? 0} found this useful
              </span>
              <span className="text-sm font-semibold transition-transform duration-300 group-hover:translate-x-1">
                Read tip →
              </span>
            </span>
          </button>
        ) : (
          <button onClick={onPost} className={`${TILE} flex h-full min-h-[280px] w-full cursor-pointer flex-col justify-end p-8`}>
            <span className="text-3xl font-black tracking-tight sm:text-4xl">No verified tips yet.</span>
            <span className="mt-2 text-secondary">Be the senior who posts the first one →</span>
          </button>
        )}
      </motion.div>

      {/* ── Stats ── */}
      <motion.div {...rise(1)} className={`${TILE} col-span-2 grid grid-cols-3 items-center gap-2 p-5 hover:translate-y-0 lg:col-span-5`}>
        {[
          { label: "Tips", value: live.length, color: "var(--purple-light)" },
          { label: "Verified", value: approved.length, color: "var(--green)" },
          { label: "Categories", value: covered, color: "var(--blue-light)" },
        ].map((s) => (
          <div key={s.label}>
            <p className="text-3xl font-black leading-none tracking-tight tabular-nums sm:text-4xl" style={{ color: s.color }}>
              {loading ? "–" : s.value}
            </p>
            <p className="mt-1.5 text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </motion.div>

      {/* ── Joining VIT journey ── */}
      <motion.div {...rise(2)} className="col-span-2 lg:col-span-5 lg:row-span-2">
        <Link href="/join" className={`${TILE} flex h-full min-h-[200px] flex-col p-5 sm:p-6`}>
          <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-blue/20 blur-3xl" />
          <span className="eyebrow relative text-blue-light">Joining VIT?</span>
          <span className="relative mt-1.5 text-2xl font-bold tracking-tight">From VITEEE to day one</span>
          <span className="relative mt-1 text-[13px] text-secondary">
            Documents, packing list, hostel booking and reporting day, from VIT&apos;s own documents.
          </span>

          {/* The seven stages as a connected rail of dots */}
          <span className="relative mt-auto flex items-center pt-5">
            {JOURNEY.map((stage, i) => (
              <span key={stage.id} className="flex flex-1 items-center last:flex-none">
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-2xs font-bold transition-transform duration-300 group-hover:scale-110"
                  style={{
                    background: `${tint(stage.accent, 15)}`,
                    color: stage.accent,
                    boxShadow: `inset 0 0 0 1px ${tint(stage.accent, 40)}`,
                    transitionDelay: `${i * 40}ms`,
                  }}
                  title={stage.title}
                >
                  {i + 1}
                </span>
                {i < JOURNEY.length - 1 && (
                  <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, ${tint(stage.accent, 40)}, ${tint(JOURNEY[i + 1].accent, 40)})` }} />
                )}
              </span>
            ))}
          </span>
        </Link>
      </motion.div>

      {/* ── Categories ── */}
      {CATEGORIES.map((cat, i) => {
        const active = activeCategory === cat;
        const count = counts[cat];
        const color = CATEGORY_COLOR[cat];

        return (
          <motion.button
            // key before the spread: after it, React's dev JSX falls back to
            // createElement and wrongly warns about unkeyed children.
            key={cat}
            {...rise(3 + i)}
            onClick={() => {
              onCategory(active ? null : cat);
              document.getElementById("tips")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            aria-pressed={active}
            className={`${TILE} col-span-1 flex min-h-[96px] cursor-pointer flex-col justify-between p-4 lg:col-span-2 ${
              count === 0 && !active ? "opacity-50 hover:opacity-80" : ""
            }`}
            style={{
              boxShadow: active
                ? `inset 0 0 0 1.5px ${color}, 0 0 30px -10px ${color}`
                : `inset 0 -3px 0 ${color}`,
              background: active ? `${tint(color, 8)}` : undefined,
            }}
          >
            <span className="flex items-center justify-between">
              <span className="text-xl transition-transform duration-300 group-hover:scale-125" aria-hidden>
                {CATEGORY_EMOJI[cat]}
              </span>
              <span className="text-2xl font-black tabular-nums tracking-tight">{loading ? "–" : count}</span>
            </span>
            <span className="text-sm font-semibold" style={{ color: active ? color : undefined }}>
              {capitalize(cat)}
            </span>
          </motion.button>
        );
      })}

      {/* ── Ask the guide ── */}
      <motion.div {...rise(9)} className={`${TILE} col-span-2 flex flex-col p-5 hover:translate-y-0 sm:p-6 lg:col-span-7 lg:row-span-2`}>
        <span aria-hidden className="pointer-events-none absolute -bottom-24 right-10 h-60 w-60 rounded-full bg-purple/20 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="eyebrow text-purple-light">✦ Ask the guide</span>
            <p className="mt-1.5 text-2xl font-bold tracking-tight">Got a question? Just ask.</p>
            <p className="mt-1 text-[13px] text-secondary">
              Answers only from VIT&apos;s documents and approved tips. No guessing.
            </p>
          </div>
        </div>
        <div className="relative mt-auto flex flex-wrap gap-2 pt-4">
          {GUIDE_STARTERS.slice(0, 3).map((q) => (
            <button
              key={q}
              onClick={() => openGuide(q)}
              className="cursor-pointer rounded-full border border-border bg-background/60 px-3 py-1.5 text-xs text-secondary transition-colors hover:border-purple/60 hover:text-foreground"
            >
              {q}
            </button>
          ))}
          <button onClick={() => openGuide()} className="btn btn-sm btn-primary rounded-full">
            Ask your own →
          </button>
        </div>
      </motion.div>

      {/* ── Map preview ── */}
      <motion.div {...rise(10)} className="col-span-2 lg:col-span-5 lg:row-span-2">
        <button onClick={onOpenMap} className={`${TILE} block h-full min-h-[200px] w-full cursor-pointer bg-[#07101f]`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/vit-campus-hd.svg"
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full scale-[1.6] object-cover opacity-80 transition-transform duration-700 group-hover:scale-[1.75]"
          />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
          <span className="absolute inset-x-5 bottom-4 flex items-end justify-between">
            <span>
              <span className="eyebrow text-cyan">Campus map</span>
              <span className="mt-1 block text-xl font-bold">Find your way around</span>
            </span>
            <span className="text-sm font-semibold text-cyan-light transition-transform duration-300 group-hover:translate-x-1">
              Open →
            </span>
          </span>
        </button>
      </motion.div>
    </div>
  );
}
