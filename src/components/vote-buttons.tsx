"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useToast } from "./toast";

interface VoteButtonsProps {
  tipId: string;
  initialScore: number;
  /** "row" for the modal footer, "column" for the card rail. */
  layout?: "row" | "column";
}

const VOTER_KEY_STORAGE = "mfg:voter-key";
const VOTE_STORAGE_PREFIX = "mfg:vote:";

/** Per-browser identity. Not secure — just stops casual double-voting. */
function getVoterKey(): string {
  try {
    let key = localStorage.getItem(VOTER_KEY_STORAGE);
    if (!key) {
      key = crypto.randomUUID();
      localStorage.setItem(VOTER_KEY_STORAGE, key);
    }
    return key;
  } catch {
    // Private mode / storage blocked — votes just won't persist across reloads.
    return crypto.randomUUID();
  }
}

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      className={`h-4 w-4 ${down ? "rotate-180" : ""}`}
      fill="currentColor"
    >
      <path d="M8 3.2c.3 0 .6.14.8.38l4.3 5.2c.5.62.06 1.55-.74 1.55H10v2.5c0 .53-.43.97-.97.97H6.97A.97.97 0 0 1 6 12.83v-2.5H3.64c-.8 0-1.24-.93-.74-1.55l4.3-5.2c.2-.24.5-.38.8-.38Z" />
    </svg>
  );
}

export function VoteButtons({
  tipId,
  initialScore,
  layout = "row",
}: VoteButtonsProps) {
  const [score, setScore] = useState(initialScore);
  const [myVote, setMyVote] = useState<-1 | 0 | 1>(0);
  const [pending, setPending] = useState(false);
  const toast = useToast();

  // Restore this browser's previous vote after mount (localStorage isn't
  // available during SSR, so reading it here avoids a hydration mismatch).
  useEffect(() => {
    // Deferred so the read lands as an update from an external store rather
    // than a synchronous setState in the effect body (which would cascade a
    // second render on mount for every card). setTimeout not rAF — rAF is
    // paused in hidden tabs.
    const timer = setTimeout(() => {
      try {
        const stored = localStorage.getItem(VOTE_STORAGE_PREFIX + tipId);
        if (stored === "1" || stored === "-1") {
          setMyVote(Number(stored) as 1 | -1);
        }
      } catch {
        /* storage unavailable — start unvoted */
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [tipId]);

  async function vote(direction: 1 | -1, e: React.MouseEvent) {
    // These live inside a clickable card; don't open the modal too.
    e.stopPropagation();
    if (pending) return;

    // Clicking your current vote again clears it, like Reddit.
    const next = myVote === direction ? 0 : direction;
    const previous = { score, myVote };

    // Optimistic: the arrow should respond instantly, not after a round trip.
    setScore((s) => s - myVote + next);
    setMyVote(next);
    setPending(true);

    try {
      const res = await fetch(`/api/tips/${tipId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voter_key: getVoterKey(), value: next }),
      });
      const data = await res.json();

      if (!res.ok) {
        setScore(previous.score);
        setMyVote(previous.myVote);
        toast({ tone: "error", title: "Vote failed", detail: data.error });
        return;
      }

      setScore(data.score);
      try {
        if (next === 0) localStorage.removeItem(VOTE_STORAGE_PREFIX + tipId);
        else localStorage.setItem(VOTE_STORAGE_PREFIX + tipId, String(next));
      } catch {
        /* not fatal — the vote still landed server-side */
      }
    } catch {
      setScore(previous.score);
      setMyVote(previous.myVote);
      toast({ tone: "error", title: "Vote failed", detail: "Network error" });
    } finally {
      setPending(false);
    }
  }

  const column = layout === "column";
  const tone =
    myVote === 1 ? "text-green" : myVote === -1 ? "text-red-light" : "text-secondary";

  return (
    <div
      className={`flex items-center rounded-full border transition-colors duration-300 ${
        column ? "flex-col px-0.5 py-1" : "gap-0.5 px-1"
      } ${
        myVote === 1
          ? "border-green/35 bg-green/[0.07]"
          : myVote === -1
            ? "border-red/35 bg-red/[0.07]"
            : "border-border/70 bg-surface-2/40"
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      <motion.button
        whileTap={{ scale: 0.8, y: -2 }}
        onClick={(e) => vote(1, e)}
        aria-label="Upvote"
        aria-pressed={myVote === 1}
        className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full transition-colors ${
          myVote === 1 ? "text-green" : "text-muted hover:bg-green/10 hover:text-green"
        }`}
      >
        <Arrow />
      </motion.button>

      {/* The number rolls in the direction of the vote. */}
      <span
        className={`relative grid h-5 min-w-[1.75rem] place-items-center overflow-hidden text-[13px] font-bold tabular-nums ${tone}`}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={score}
            initial={{ y: myVote === -1 ? -12 : 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: myVote === -1 ? 12 : -12, opacity: 0 }}
            transition={{ type: "spring", damping: 22, stiffness: 420 }}
          >
            {score}
          </motion.span>
        </AnimatePresence>
      </span>

      <motion.button
        whileTap={{ scale: 0.8, y: 2 }}
        onClick={(e) => vote(-1, e)}
        aria-label="Downvote"
        aria-pressed={myVote === -1}
        className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full transition-colors ${
          myVote === -1
            ? "text-red-light"
            : "text-muted hover:bg-red/10 hover:text-red-light"
        }`}
      >
        <Arrow down />
      </motion.button>
    </div>
  );
}
