"use client";

import { useEffect, useState } from "react";
import type { Role } from "@/types/database";
import { useToast } from "./toast";

type Account = {
  email: string;
  name: string;
  role: Role;
  approved_count: number;
  karma: number;
};

const ROLE_STYLE: Record<Role, { color: string; label: string }> = {
  head_developer: { color: "#ff3b5c", label: "Head dev" },
  moderator: { color: "#b14aff", label: "Moderator" },
  senior: { color: "#22d3ee", label: "Senior" },
  fresher: { color: "#6e6787", label: "Fresher" },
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
        title: `${data.account.name} is now ${data.account.role}`,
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

  return (
    <div className="space-y-3">
      <div className="panel p-4">
        <h3 className="font-mono text-[10px] font-bold uppercase tracking-widest text-red-light">
          ⚙ Role administration
        </h3>
        <p className="mt-1 font-mono text-[10px] leading-relaxed text-muted">
          {
            "// the person must sign in once before they can be given a role"
          }
        </p>

        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div className="min-w-[14rem] flex-1">
            <label
              htmlFor="admin-email"
              className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted"
            >
              Google email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="someone@gmail.com"
              className="w-full"
            />
          </div>

          <div>
            <label
              htmlFor="admin-role"
              className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted"
            >
              Role
            </label>
            <select
              id="admin-role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
            >
              {ASSIGNABLE.map((r) => (
                <option key={r} value={r}>
                  {ROLE_STYLE[r].label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={assign}
            disabled={busy || !email.trim()}
            className="chamfer cursor-pointer border border-red/50 bg-red/15 px-3 py-2 font-mono text-[11px] font-bold text-red-light transition-all hover:bg-red/25 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Applying…" : "Set role"}
          </button>
        </div>
      </div>

      <div className="panel p-4">
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
          Accounts {accounts ? `(${accounts.length})` : ""}
        </p>

        {error ? (
          <p className="mt-2 text-[13px] text-red-light">{error}</p>
        ) : accounts === null ? (
          <div className="mt-2 space-y-1.5">
            <div className="skeleton h-8 w-full" />
            <div className="skeleton h-8 w-full" />
          </div>
        ) : accounts.length === 0 ? (
          <p className="mt-2 text-[13px] text-muted">No accounts yet.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {accounts.map((a) => {
              const style = ROLE_STYLE[a.role] ?? ROLE_STYLE.fresher;
              return (
                <li
                  key={a.email}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2/50 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">{a.name}</p>
                    <p className="truncate font-mono text-[10px] text-muted">
                      {a.email} · {a.approved_count} approved · {a.karma} karma
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider"
                    style={{ color: style.color, background: `${style.color}1f` }}
                  >
                    {style.label}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
