/**
 * Reputation tiers.
 *
 * Earned by getting tips through moderation, not by posting volume — the point
 * is to signal "this person's advice held up", which is the only thing a
 * fresher actually cares about. Karma (votes on approved tips) breaks ties.
 *
 * Deliberately not a security boundary: identity is a browser-generated key
 * until there's real auth, so treat a badge as a social signal only.
 */

export type ReputationTier = {
  id: string;
  label: string;
  /** Minimum approved tips to reach this tier. */
  minApproved: number;
  color: string;
  blurb: string;
};

export const TIERS: ReputationTier[] = [
  {
    id: "new",
    label: "New here",
    minApproved: 0,
    color: "var(--c-grey)",
    blurb: "No tips through moderation yet.",
  },
  {
    id: "contributor",
    label: "Contributor",
    minApproved: 1,
    color: "var(--c-cyan)",
    blurb: "Has had tips approved.",
  },
  {
    id: "trusted",
    label: "Trusted Senior",
    minApproved: 5,
    color: "var(--c-purple)",
    blurb: "Five or more tips have survived moderation.",
  },
  {
    id: "veteran",
    label: "Campus Veteran",
    minApproved: 15,
    color: "var(--c-red)",
    blurb: "Fifteen or more approved tips. Knows the place.",
  },
];

export function tierFor(approvedCount: number): ReputationTier {
  // Walk down from the top so the highest matching tier wins.
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (approvedCount >= TIERS[i].minApproved) return TIERS[i];
  }
  return TIERS[0];
}

/** How many more approvals until the next tier, or null at the top. */
export function nextTierGap(
  approvedCount: number,
): { tier: ReputationTier; remaining: number } | null {
  const next = TIERS.find((t) => t.minApproved > approvedCount);
  if (!next) return null;
  return { tier: next, remaining: next.minApproved - approvedCount };
}
