"use client";

import type { Role } from "@/types/database";

const ROLES: { value: Role; label: string; desc: string; tone: string }[] = [
  { value: "fresher", label: "Fresher", desc: "Browse tips", tone: "#22d3ee" },
  { value: "senior", label: "Senior", desc: "Submit tips", tone: "#b14aff" },
  { value: "moderator", label: "Moderator", desc: "Review & manage", tone: "#ff3b5c" },
];

interface RoleSwitcherProps {
  currentRole: Role;
  onRoleChange: (role: Role) => void;
}

export function RoleSwitcher({ currentRole, onRoleChange }: RoleSwitcherProps) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-surface/70 p-1 backdrop-blur">
      {ROLES.map(({ value, label, desc, tone }) => {
        const active = currentRole === value;

        return (
          <button
            key={value}
            onClick={() => onRoleChange(value)}
            title={desc}
            style={
              active
                ? {
                    background: `${tone}1f`,
                    color: tone,
                    borderColor: `${tone}66`,
                    boxShadow: `0 0 18px -4px ${tone}80`,
                  }
                : undefined
            }
            className={`chamfer cursor-pointer border px-3 py-1.5 font-mono text-xs transition-all duration-200 active:scale-95 ${
              active
                ? "font-bold"
                : "border-transparent text-muted hover:bg-surface-2 hover:text-foreground"
            }`}
          >
            <span className="flex items-center gap-1.5">
              {active && (
                <span
                  className="h-1.5 w-1.5 animate-glow-pulse rounded-full"
                  style={{ background: tone }}
                />
              )}
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
