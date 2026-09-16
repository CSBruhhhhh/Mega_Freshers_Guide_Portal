"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Header } from "@/components/header";
import { GuideChat, openGuide } from "@/components/guide-chat";
import { useViewer } from "@/lib/use-viewer";
import { JOURNEY, JOURNEY_YEAR, SOURCES, journeyItemId } from "@/lib/journey";
import { tint } from "@/lib/utils";

const STORAGE_KEY = "mfg:journey-done";

export default function JoinPage() {
  const { viewer, signIn, signOut } = useViewer();
  // Ticked items, kept per device. Deliberately not tied to an account:
  // most people using this page haven't joined yet, so they can't sign in.
  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    // setTimeout, not rAF: rAF stalls in background tabs (see CLAUDE.md).
    const timer = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
        if (Array.isArray(saved)) setDone(new Set(saved.filter((x) => typeof x === "string")));
      } catch {
        /* storage blocked or corrupt — start fresh */
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  function toggle(id: string) {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        /* not fatal — ticks just won't survive a reload */
      }
      return next;
    });
  }

  const total = useMemo(() => JOURNEY.reduce((n, s) => n + s.items.length, 0), []);
  const progress = total ? done.size / total : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Header viewer={viewer} onSignIn={signIn} onSignOut={signOut} />
      <div aria-hidden className="dot-grid pointer-events-none fixed inset-0 -z-10" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-8 sm:pt-12">
        {/* ── Hero ── */}
        <section className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow flex items-center gap-2 text-purple-light">
              <span className="h-1.5 w-1.5 rounded-full bg-purple shadow-[0_0_8px_var(--purple)]" />
              From VITEEE to day one · {JOURNEY_YEAR}
            </p>
            <h1 className="mt-3 text-4xl font-black leading-[1.02] tracking-tight sm:text-6xl">
              Joining VIT Vellore,{" "}
              <span className="gradient-text">step by step.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-md leading-relaxed text-secondary">
              Every step below comes from a document VIT published, linked right
              beside it. Tick things off as you go. Your progress is saved on this
              device.
            </p>
          </div>

          <div className="panel relative overflow-hidden p-5 lg:col-span-4">
            <span aria-hidden className="spectrum-bg absolute inset-x-0 top-0 h-px" />
            <div className="flex items-end justify-between">
              <div>
                <p className="text-4xl font-black tabular-nums tracking-tight">
                  {Math.round(progress * 100)}%
                </p>
                <p className="mt-1 text-xs text-muted">
                  {done.size} of {total} steps done
                </p>
              </div>
              <button onClick={() => openGuide()} className="btn btn-primary">
                ✦ Ask the guide
              </button>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-3">
              <motion.div
                className="spectrum-bg h-full rounded-full"
                initial={false}
                animate={{ width: `${progress * 100}%` }}
                transition={{ type: "spring", damping: 30, stiffness: 200 }}
              />
            </div>
          </div>
        </section>

        {/* ── Stage jump links ── */}
        <nav className="no-scrollbar sticky top-[54px] z-30 -mx-4 mt-10 flex gap-2 overflow-x-auto border-y border-border/60 bg-background/80 px-4 py-3 backdrop-blur-xl sm:top-[83px]">
          {JOURNEY.map((stage, i) => {
            const stageDone = stage.items.every((_, j) => done.has(journeyItemId(stage.id, j)));
            return (
              <a
                key={stage.id}
                href={`#${stage.id}`}
                className="flex shrink-0 items-center gap-2 rounded-full border border-border bg-surface/60 py-1.5 pl-1.5 pr-3 text-[13px] font-medium text-secondary transition-colors hover:border-border-bright hover:text-foreground"
              >
                <span
                  className="grid h-5 w-5 place-items-center rounded-full text-2xs font-bold"
                  style={{
                    background: stageDone ? stage.accent : `${tint(stage.accent, 15)}`,
                    color: stageDone ? "var(--on-color)" : stage.accent,
                  }}
                >
                  {stageDone ? "✓" : i + 1}
                </span>
                {stage.title}
              </a>
            );
          })}
        </nav>

        {/* ── Stages ── */}
        <ol className="relative mt-10 space-y-6">
          {JOURNEY.map((stage, i) => {
            const stageDone = stage.items.filter((_, j) => done.has(journeyItemId(stage.id, j))).length;

            return (
              <motion.li
                key={stage.id}
                id={stage.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ type: "spring", damping: 28, stiffness: 220 }}
                className="panel relative scroll-mt-40 overflow-hidden"
              >
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-px"
                  style={{ background: `linear-gradient(90deg, transparent, ${stage.accent}, transparent)` }}
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full opacity-[0.12] blur-3xl"
                  style={{ background: stage.accent }}
                />

                <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-12">
                  {/* Stage heading */}
                  <div className="lg:col-span-4">
                    <div className="lg:sticky lg:top-44">
                      <span
                        className="text-6xl font-black leading-none tracking-tighter text-transparent"
                        style={{ WebkitTextStroke: `1.5px ${tint(stage.accent, 53)}` }}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h2 className="mt-3 text-2xl font-bold tracking-tight">{stage.title}</h2>
                      <p className="mt-1 text-sm text-muted">{stage.when}</p>
                      <div className="mt-4 flex items-center gap-2 text-xs text-muted">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-3">
                          <div
                            className="h-full rounded-full transition-[width] duration-500"
                            style={{
                              width: `${(stageDone / stage.items.length) * 100}%`,
                              background: stage.accent,
                            }}
                          />
                        </div>
                        {stageDone}/{stage.items.length}
                      </div>
                    </div>
                  </div>

                  {/* Checklist */}
                  <ul className="space-y-2 lg:col-span-8">
                    {stage.items.map((item, j) => {
                      const id = journeyItemId(stage.id, j);
                      const checked = done.has(id);

                      return (
                        <li
                          key={id}
                          className={`flex gap-3 rounded-2xl border p-3.5 transition-colors ${
                            checked
                              ? "border-transparent bg-surface-2/30"
                              : "border-border/70 bg-surface/40"
                          }`}
                        >
                          <button
                            onClick={() => toggle(id)}
                            role="checkbox"
                            aria-checked={checked}
                            aria-label={checked ? "Mark as not done" : "Mark as done"}
                            className="mt-0.5 grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-lg border-2 transition-all active:scale-90"
                            style={{
                              borderColor: checked ? stage.accent : "var(--border-bright)",
                              background: checked ? stage.accent : "transparent",
                            }}
                          >
                            {checked && (
                              <motion.svg
                                initial={{ pathLength: 0, opacity: 0 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                viewBox="0 0 16 16"
                                className="h-3.5 w-3.5"
                                aria-hidden
                              >
                                <motion.path
                                  d="M3.5 8.5l3 3 6-7"
                                  fill="none"
                                  style={{ stroke: "var(--on-color)" }}
                                  strokeWidth="2.4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.25 }}
                                />
                              </motion.svg>
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-md leading-relaxed transition-colors ${
                                checked ? "text-muted line-through decoration-muted/40" : "text-foreground/90"
                              }`}
                            >
                              {item.text}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {item.link && (
                                <a
                                  href={item.link.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="chip border transition-colors hover:brightness-125"
                                  style={{
                                    color: stage.accent,
                                    borderColor: `${tint(stage.accent, 33)}`,
                                    background: `${tint(stage.accent, 8)}`,
                                  }}
                                >
                                  {item.link.label} ↗
                                </a>
                              )}
                              {item.sources.map((s) => (
                                <a
                                  key={s}
                                  href={SOURCES[s].url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="chip text-muted transition-colors hover:text-secondary"
                                  title="Official VIT source"
                                >
                                  Source: {SOURCES[s].label} ↗
                                </a>
                              ))}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </motion.li>
            );
          })}
        </ol>

        {/* ── Hand-off to the crowdsourced side ── */}
        <section className="panel relative mt-10 overflow-hidden p-6 sm:p-10">
          <span aria-hidden className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-red/15 blur-3xl" />
          <span aria-hidden className="pointer-events-none absolute -top-24 left-1/3 h-64 w-64 rounded-full bg-purple/15 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">What the documents skip</p>
              <h2 className="mt-2 max-w-xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Late-night food, hostel realities, which lab runs out of water.
              </h2>
              <p className="mt-2 text-sm text-secondary">Real tips from seniors, checked by moderators.</p>
            </div>
            <Link href="/" className="btn btn-primary btn-lg shrink-0">
              Browse campus tips →
            </Link>
          </div>
        </section>

        <p className="mt-8 text-center text-xs leading-relaxed text-muted">
          Unofficial and not affiliated with VIT. Checked against VIT&apos;s {JOURNEY_YEAR}{" "}
          documents. Rules change every year, so if anything here conflicts with your
          admission letter, the letter wins.
        </p>
      </main>

      <GuideChat />
    </div>
  );
}
