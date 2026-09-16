"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ToastTone = "info" | "success" | "warn" | "error";

type Toast = {
  id: number;
  tone: ToastTone;
  title: string;
  detail?: string;
};

/** Hard cap on what's visible. Anything beyond this waits its turn. */
const MAX_VISIBLE = 3;
const DISMISS_MS = 4500;

const TONE_STYLE: Record<ToastTone, { accent: string; icon: string }> = {
  info: { accent: "var(--blue)", icon: "◆" },
  success: { accent: "var(--green)", icon: "✓" },
  warn: { accent: "var(--purple)", icon: "⚠" },
  error: { accent: "var(--red)", icon: "✕" },
};

const ToastContext = createContext<(t: Omit<Toast, "id">) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const push = useCallback((toast: Omit<Toast, "id">) => {
    setQueue((current) => [...current, { ...toast, id: nextId.current++ }]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setQueue((current) => current.filter((t) => t.id !== id));
  }, []);

  // Only the visible slice is rendered; the rest queue up behind it.
  const visible = queue.slice(0, MAX_VISIBLE);

  return (
    <ToastContext.Provider value={push}>
      {children}

      <div className="pointer-events-none fixed bottom-20 right-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
        {visible.map((toast, i) => (
          <ToastCard
            key={toast.id}
            toast={toast}
            index={i}
            onDismiss={() => dismiss(toast.id)}
          />
        ))}

        {queue.length > MAX_VISIBLE && (
          <p className="pointer-events-none text-right text-2xs text-muted">
            +{queue.length - MAX_VISIBLE} more
          </p>
        )}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({
  toast,
  index,
  onDismiss,
}: {
  toast: Toast;
  index: number;
  onDismiss: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const { accent, icon } = TONE_STYLE[toast.tone];

  useEffect(() => {
    // Play the exit animation before actually removing it from the queue.
    const exit = setTimeout(() => setLeaving(true), DISMISS_MS);
    const remove = setTimeout(onDismiss, DISMISS_MS + 220);
    return () => {
      clearTimeout(exit);
      clearTimeout(remove);
    };
  }, [onDismiss]);

  return (
    <div
      className={`glass pointer-events-auto relative overflow-hidden rounded-2xl p-3.5 shadow-2xl ${
        leaving ? "animate-toast-out" : "animate-toast-in"
      }`}
      style={{
        animationDelay: `${index * 40}ms`,
        borderColor: `color-mix(in srgb, ${accent} 35%, transparent)`,
        background: "rgba(12, 11, 18, 0.95)",
      }}
      role="status"
    >
      <div className="flex items-start gap-3">
        <span
          className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold"
          style={{
            color: accent,
            background: `color-mix(in srgb, ${accent} 16%, transparent)`,
          }}
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold leading-snug">{toast.title}</p>
          {toast.detail && (
            <p className="mt-0.5 text-[12px] leading-relaxed text-secondary">
              {toast.detail}
            </p>
          )}
        </div>
        <button
          onClick={() => {
            setLeaving(true);
            setTimeout(onDismiss, 200);
          }}
          aria-label="Dismiss notification"
          className="cursor-pointer text-xs text-muted transition-colors hover:text-foreground"
        >
          ✕
        </button>
      </div>

      {/* Countdown rail — shows how long it'll stick around */}
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-px animate-toast-timer"
        style={{ background: accent, animationDuration: `${DISMISS_MS}ms` }}
      />
    </div>
  );
}
