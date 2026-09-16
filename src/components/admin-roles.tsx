"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Role } from "@/types/database";
import { useToast } from "./toast";
import { tint } from "@/lib/utils";

type Account = {
  email: string;
  name: string;
  role: Role;
  approved_count: number;
  karma: number;
};

const ROLE_STYLE: Record<Role, { color: string; label: string; blurb: string }> = {
  fresher: { color: "var(--c-grey)", label: "Fresher", blurb: "Can post and vote." },
  senior: { color: "var(--c-cyan)", label: "Senior", blurb: "Same as fresher, for now." },
  moderator: { color: "var(--c-purple)", label: "Moderator", blurb: "Approves, rejects, takes down." },
  head_developer: { color: "var(--c-red)", label: "Head dev", blurb: "Everything, including roles." },
};

const ASSIGNABLE: Role[] = ["fresher", "senior", "moderator", "head_developer"];

/**
 * Role administration for head developers.
 *
 * Every action here is re-authorised server-side and again inside the SQL
 * function, so this panel being reachable never grants anything by itself.
 */
export function AdminRoles() {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("moderator");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/admin/roles");
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error ?? `HTTP ${res.status}`);
          setAccounts([]);
          return;
        }
        setError(null);
        setAccounts(data.accounts);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Network error");
          setAccounts([]);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reload]);

  const roleCounts = useMemo(() => {
    const c: Record<Role, number> = { fresher: 0, senior: 0, moderator: 0, head_developer: 0 };
    for (const a of accounts ?? []) c[a.role] = (c[a.role] ?? 0) + 1;
    return c;
  }, [accounts]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (accounts ?? []).filter(
      (a) => !q || a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q),
    );
  }, [accounts, query]);

  async function assign() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), role }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast({ tone: "error", title: "Couldn't set role", detail: data.error });
        return;
      }

      toast({
        tone: "success",
        title: `${data.account.name} is now ${ROLE_STYLE[data.account.role as Role]?.label ?? data.account.role}`,
        detail: data.account.email,
      });
      setEmail("");
      setReload((n) => n + 1);
    } catch (err) {
      toast({
        tone: "error",
        title: "Couldn't set role",
        detail: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setBusy(false);
    }
  }

  /** Clicking an account loads it into the form rather than changing it
   *  directly — role changes should always be a deliberate second step. */
  function edit(account: Account) {
    setEmail(account.email);
    setRole(account.role);
    emailRef.current?.focus();
    emailRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[360px_1fr] lg:items-start">
      {/* ── Grant form ── */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (email.trim()) void assign();
        }}
        className="panel relative overflow-hidden p-5 lg:sticky lg:top-28"
      >
        <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red to-transparent" />
        <p className="eyebrow text-red-light">Role administration</p>
        <h3 className="mt-1.5 text-lg font-bold">Grant or change access</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          They need to have signed in once, so an account exists to promote.
        </p>

        <label htmlFor="admin-email" className="mt-5 block text-xs font-medium text-secondary">
          Google email
        </label>
        <input
          ref={emailRef}
          id="admin-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="someone@gmail.com"
          className="mt-1.5 w-full"
        />

        <p className="mt-4 text-xs font-medium text-secondary">Role</p>
        <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Role">
          {ASSIGNABLE.map((r) => {
            const s = ROLE_STYLE[r];
            const active = role === r;
            return (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setRole(r)}
                className={`relative cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                  active ? "" : "border-border bg-surface/50 hover:border-border-bright"
                }`}
                style={
                  active
                    ? { borderColor: `${tint(s.color, 60)}`, background: `${tint(s.color, 8)}`, boxShadow: `0 0 20px -10px ${s.color}` }
                    : undefined
                }
              >
                <span className="flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: active ? s.color : undefined }}>
                  <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="mt-0.5 block text-2xs leading-snug text-muted">{s.blurb}</span>
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={busy || !email.trim()}
          className="btn btn-danger btn-lg mt-5 w-full"
        >
          {busy ? "Applying…" : `Make ${ROLE_STYLE[role].label.toLowerCase()}`}
        </button>
      </form>

      {/* ── Account list ── */}
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 p-4">
          <div>
            <p className="text-[13px] font-semibold">
              Accounts{" "}
              <span className="font-normal text-muted">{accounts ? accounts.length : ""}</span>
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {ASSIGNABLE.slice()
                .reverse()
                .map((r) => (
                  <span
                    key={r}
                    className="chip"
                    style={{ color: ROLE_STYLE[r].color, background: `${tint(ROLE_STYLE[r].color, 9)}` }}
                  >
                    {roleCounts[r]} {ROLE_STYLE[r].label.toLowerCase()}
                  </span>
                ))}
            </div>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name or email"
            aria-label="Filter accounts"
            className="w-full py-2 text-[13px] sm:w-56"
          />
        </div>

        {error ? (
          <p className="p-4 text-[13px] text-red-light">{error}</p>
        ) : accounts === null ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <p className="p-8 text-center text-[13px] text-muted">
            {accounts.length === 0 ? "No accounts yet." : "No accounts match that."}
          </p>
        ) : (
          <ul className="divide-y divide-border/50">
            <AnimatePresence initial={false}>
              {visible.map((a) => {
                const style = ROLE_STYLE[a.role] ?? ROLE_STYLE.fresher;
                const selected = email.trim().toLowerCase() === a.email.toLowerCase();
                return (
                  <motion.li
                    key={a.email}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <button
                      onClick={() => edit(a)}
                      className={`group flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors ${
                        selected ? "bg-red/[0.06]" : "hover:bg-surface-2/50"
                      }`}
                    >
                      <span
                        aria-hidden
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold"
                        style={{
                          background: `linear-gradient(135deg, ${tint(style.color, 25)}, ${tint(style.color, 6)})`,
                          color: style.color,
                          boxShadow: `inset 0 0 0 1px ${tint(style.color, 25)}`,
                        }}
                      >
                        {a.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{a.name}</span>
                        <span className="block truncate text-xs text-muted">
                          {a.email} · {a.approved_count} approved · {a.karma} karma
                        </span>
                      </span>
                      <span
                        className="chip shrink-0"
                        style={{ color: style.color, background: `${tint(style.color, 11)}` }}
                      >
                        {style.label}
                      </span>
                      <span className="hidden text-xs text-muted opacity-0 transition-opacity group-hover:opacity-100 sm:inline">
                        Edit →
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
}
