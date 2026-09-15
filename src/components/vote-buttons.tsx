"use client";

import { useEffect, useState } from "react";
import { useToast } from "./toast";

interface VoteButtonsProps {
  tipId: string;
  initialScore: number;
  /** "row" for the compact card variant, "column" for the modal. */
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

  return (
    <div
      className={`flex items-center ${column ? "flex-col gap-0.5" : "gap-1"}`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        onClick={(e) => vote(1, e)}
        aria-label="Upvote"
        aria-pressed={myVote === 1}
        className={`cursor-pointer rounded px-1 leading-none transition-all duration-150 active:scale-90 ${
          myVote === 1
            ? "text-green"
            : "text-muted hover:bg-surface-2 hover:text-green"
        }`}
      >
        ▲
      </button>

      <span
        className={`min-w-[1.5rem] text-center font-mono text-[11px] font-bold tabular-nums transition-colors ${
          myVote === 1 ? "text-green" : myVote === -1 ? "text-red-light" : "text-secondary"
        }`}
      >
        {score}
      </span>

      <button
        onClick={(e) => vote(-1, e)}
        aria-label="Downvote"
        aria-pressed={myVote === -1}
        className={`cursor-pointer rounded px-1 leading-none transition-all duration-150 active:scale-90 ${
          myVote === -1
            ? "text-red-light"
            : "text-muted hover:bg-surface-2 hover:text-red-light"
        }`}
      >
        ▼
      </button>
    </div>
  );
}
