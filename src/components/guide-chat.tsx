"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import type { GuideMessage, GuideReply } from "@/app/api/guide/route";
import { CATEGORY_COLOR, CATEGORY_EMOJI, tint } from "@/lib/utils";

type Entry =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; question: string; reply: GuideReply }
  | { id: number; role: "error"; text: string };

const OPEN_EVENT = "mfg:open-guide";

export const GUIDE_STARTERS = [
  "What documents do I carry on reporting day?",
  "What should I pack for the hostel?",
  "Which gate do I enter through?",
  "Where can I eat late at night?",
];

/** Opens the guide from anywhere on the page, optionally asking a question. */
export function openGuide(question?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { question } }));
}

/**
 * Hand-off for questions the guide can't answer from its sources. The prompt
 * is pre-filled, but the other assistant is NOT held to our sources, so the
 * wording nudges it to flag uncertainty — rules change every admission year.
 */
function handoffPrompt(question: string) {
  return `I'm joining VIT Vellore as a fresher. ${question} If you're not sure or it may have changed this year, please say so and point me to the official VIT page.`;
}

function SparkIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7L4.5 10.9 10.1 9Z" />
      <path d="M19 3v3M17.5 4.5h3" />
    </svg>
  );
}

/** The model is told to use "- " lines for lists; render those as a real list. */
function AnswerText({ text }: { text: string }) {
  const blocks: ({ kind: "p"; text: string } | { kind: "ul"; items: string[] })[] = [];

  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t) continue;
    if (/^[-•*]\s+/.test(t)) {
      const item = t.replace(/^[-•*]\s+/, "");
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(item);
      else blocks.push({ kind: "ul", items: [item] });
    } else {
      blocks.push({ kind: "p", text: t });
    }
  }

  return (
    <div className="space-y-2">
      {blocks.map((b, i) =>
        b.kind === "p" ? (
          <p key={i}>{b.text}</p>
        ) : (
          <ul key={i} className="space-y-1.5">
            {b.items.map((item, j) => (
              <li key={j} className="flex gap-2">
                <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-purple-light" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

interface GuideChatProps {
  /** Open a related tip in place. Without it, tips link to the home feed. */
  onOpenTip?: (tipId: string) => void;
}

export function GuideChat({ onOpenTip }: GuideChatProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const nextId = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Mirrors state for the event listener, which is registered once.
  const entriesRef = useRef<Entry[]>([]);
  const pendingRef = useRef(false);

  useEffect(() => {
    entriesRef.current = entries;
    // Keep the newest message in view.
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [entries, pending]);

  async function ask(raw: string) {
    const question = raw.trim().slice(0, 600);
    if (!question || pendingRef.current) return;

    const history: GuideMessage[] = entriesRef.current.flatMap((e): GuideMessage[] =>
      e.role === "user"
        ? [{ role: "user", text: e.text }]
        : e.role === "assistant"
          ? [{ role: "assistant", text: e.reply.answer }]
          : [],
    );

    const userEntry: Entry = { id: nextId.current++, role: "user", text: question };
    entriesRef.current = [...entriesRef.current, userEntry];
    setEntries(entriesRef.current);
    setInput("");
    pendingRef.current = true;
    setPending(true);

    let next: Entry;
    try {
      const res = await fetch("/api/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...history, { role: "user", text: question }] }),
      });
      const data = await res.json();
      next = res.ok
        ? { id: nextId.current++, role: "assistant", question, reply: data as GuideReply }
        : { id: nextId.current++, role: "error", text: data.error ?? `Something went wrong (${res.status}).` };
    } catch {
      next = { id: nextId.current++, role: "error", text: "Couldn't reach the guide. Check your connection." };
    }

    entriesRef.current = [...entriesRef.current, next];
    setEntries(entriesRef.current);
    pendingRef.current = false;
    setPending(false);
  }

  // Other parts of the page open the guide (and optionally ask) via an event,
  // so tiles and buttons don't need a prop chain down to this component.
  useEffect(() => {
    function handle(e: Event) {
      const question = (e as CustomEvent<{ question?: string }>).detail?.question;
      setOpen(true);
      if (question) void ask(question);
      else setTimeout(() => inputRef.current?.focus(), 250);
    }
    window.addEventListener(OPEN_EVENT, handle);
    return () => window.removeEventListener(OPEN_EVENT, handle);
    // ask only touches refs and setters, so registering once is correct.
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function openTip(id: string) {
    if (onOpenTip) {
      onOpenTip(id);
    } else {
      router.push(`/?tip=${id}`);
    }
  }

  return (
    <>
      {/* Launcher */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 12 }}
            transition={{ type: "spring", damping: 22, stiffness: 320 }}
            onClick={() => {
              setOpen(true);
              setTimeout(() => inputRef.current?.focus(), 250);
            }}
            className="group fixed bottom-5 right-5 z-[70] flex cursor-pointer items-center gap-2 rounded-full p-[1.5px] shadow-[0_12px_40px_-10px_rgba(177,74,255,0.8)]"
            style={{ background: "linear-gradient(120deg, var(--brand-from), var(--brand-to))" }}
            aria-label="Ask the guide"
          >
            <span className="flex items-center gap-2 rounded-full bg-background/90 px-4 py-3 text-sm font-semibold backdrop-blur-xl transition-colors group-hover:bg-background/70">
              <SparkIcon className="h-4 w-4 text-purple-light transition-transform duration-500 group-hover:rotate-90" />
              Ask the guide
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Freshers' guide assistant"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className="fixed inset-0 z-[75] flex flex-col overflow-hidden border-border bg-elevated backdrop-blur-2xl sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(680px,calc(100vh-2.5rem))] sm:w-[410px] sm:origin-bottom-right sm:rounded-3xl sm:border sm:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
          >
            <span aria-hidden className="spectrum-bg absolute inset-x-0 top-0 h-px" />
            <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-purple/20 blur-3xl" />

            {/* Header */}
            <div className="relative flex items-center gap-3 border-b border-border/70 px-4 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-purple/15 text-purple-light">
                <SparkIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-tight">The Guide</p>
                <p className="truncate text-2xs text-muted">
                  Answers from official VIT documents &amp; approved tips
                </p>
              </div>
              {entries.length > 0 && (
                <button
                  onClick={() => {
                    entriesRef.current = [];
                    setEntries([]);
                  }}
                  className="btn btn-sm btn-ghost"
                  title="Start a new conversation"
                >
                  New
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                aria-label="Close guide"
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="relative flex-1 space-y-4 overflow-y-auto px-4 py-5">
              {entries.length === 0 && (
                <div className="animate-fade-up">
                  <p className="text-lg font-bold leading-snug">
                    Hey 👋 Just got through VITEEE, or already on campus?
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-secondary">
                    Ask about counselling, documents, packing, reporting day, or
                    anything seniors have posted tips on. If I don&apos;t know, I&apos;ll
                    say so instead of guessing.
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    {GUIDE_STARTERS.map((q) => (
                      <button
                        key={q}
                        onClick={() => void ask(q)}
                        className="cursor-pointer rounded-2xl border border-border bg-surface/60 px-3.5 py-2.5 text-left text-[13px] text-secondary transition-colors hover:border-purple/50 hover:bg-purple/[0.06] hover:text-foreground"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {entries.map((entry) =>
                entry.role === "user" ? (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-end"
                  >
                    <p className="max-w-[85%] rounded-2xl rounded-br-md bg-purple/20 px-3.5 py-2.5 text-sm leading-relaxed text-foreground">
                      {entry.text}
                    </p>
                  </motion.div>
                ) : entry.role === "error" ? (
                  <motion.p
                    key={entry.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl border border-red/30 bg-red/10 px-3.5 py-2.5 text-[13px] text-red-light"
                  >
                    {entry.text}
                  </motion.p>
                ) : (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-2.5"
                  >
                    <div className="max-w-[92%] rounded-2xl rounded-bl-md bg-surface-2 px-3.5 py-3 text-sm leading-relaxed text-foreground/90">
                      <AnswerText text={entry.reply.answer} />
                    </div>

                    {entry.reply.sources.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {entry.reply.sources.map((s) => (
                          <a
                            key={s.href}
                            href={s.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="chip border border-green/25 bg-green/[0.07] text-green transition-colors hover:bg-green/15"
                          >
                            ✓ {s.label} ↗
                          </a>
                        ))}
                      </div>
                    )}

                    {entry.reply.related.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="eyebrow">Related tips</p>
                        {entry.reply.related.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => openTip(t.id)}
                            className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface/60 px-3 py-2.5 text-left transition-colors hover:border-border-bright hover:bg-surface-2"
                          >
                            <span
                              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm"
                              style={{ background: `${tint(CATEGORY_COLOR[t.category], 12)}` }}
                            >
                              {CATEGORY_EMOJI[t.category]}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-semibold">{t.title}</span>
                              {t.location && (
                                <span className="block truncate text-2xs text-muted">📍 {t.location}</span>
                              )}
                            </span>
                            <span className="text-muted transition-transform group-hover:translate-x-0.5">→</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {!entry.reply.answered && (
                      <div className="rounded-2xl border border-border bg-surface/50 p-3">
                        <p className="text-xs text-secondary">
                          Want a general answer? Ask another assistant. It isn&apos;t
                          checked against VIT&apos;s documents, so double-check anything important.
                        </p>
                        <div className="mt-2.5 flex gap-2">
                          <a
                            href={`https://chatgpt.com/?q=${encodeURIComponent(handoffPrompt(entry.question))}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-ghost flex-1"
                          >
                            Ask ChatGPT ↗
                          </a>
                          <a
                            href={`https://claude.ai/new?q=${encodeURIComponent(handoffPrompt(entry.question))}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-ghost flex-1"
                          >
                            Ask Claude ↗
                          </a>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ),
              )}

              {pending && (
                <div className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-surface-2 px-4 py-3.5" aria-label="The guide is typing">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="h-1.5 w-1.5 animate-glow-pulse rounded-full bg-purple-light"
                      style={{ animationDelay: `${i * 160}ms` }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ask(input);
              }}
              className="relative border-t border-border/70 p-3"
            >
              <div className="flex items-end gap-2 rounded-2xl border border-border bg-surface/70 p-1.5 pl-3.5 transition-colors focus-within:border-purple/60">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void ask(input);
                    }
                  }}
                  rows={1}
                  maxLength={600}
                  placeholder="Ask anything about joining VIT…"
                  aria-label="Your question"
                  className="max-h-28 min-h-[40px] flex-1 resize-none border-0 bg-transparent px-0 py-2.5 text-sm shadow-none focus:bg-transparent focus:shadow-none"
                />
                <button
                  type="submit"
                  disabled={pending || !input.trim()}
                  aria-label="Send"
                  className="btn btn-primary h-10 w-10 shrink-0 rounded-xl p-0"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M12 19V5M6 11l6-6 6 6" />
                  </svg>
                </button>
              </div>
              <p className="mt-2 text-center text-[10px] text-muted/80">
                Unofficial. If anything conflicts with your admission letter, the letter wins.
              </p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
