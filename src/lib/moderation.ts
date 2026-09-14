import type { Tip } from "@/types/database";

// Shape written into the `moderation` table for each submitted tip.
export type ModerationVerdict = {
  similarity_score: number; // 0..1, how close the closest existing tip is
  duplicate: boolean;
  conflict: boolean;
  reason: string;
};

// Only the fields the model needs to judge a tip — keeps the prompt small.
type TipSummary = Pick<Tip, "id" | "title" | "content" | "location">;

// gemini-2.5-flash is closed to new API keys; the API itself points new
// projects at 3.6-flash. Override with GEMINI_MODEL if you need another.
const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.6-flash";
const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

// How many existing tips from the same category to compare against. Campus
// categories stay small, and an unbounded list would blow up the prompt.
const MAX_COMPARISONS = 25;

const SYSTEM_PROMPT = `You moderate crowdsourced campus tips for university freshers.

You will be given a NEW tip and a list of EXISTING tips from the same category.
Judge the new tip against the existing ones and return:

- similarity_score: 0.0 to 1.0 — how close the new tip is to the SINGLE most
  similar existing tip. 0.0 means unrelated, 1.0 means essentially the same tip.
- duplicate: true only if the new tip conveys substantially the same advice as an
  existing tip. Tips about the same place but making DIFFERENT points are not
  duplicates.
- conflict: true only if the new tip makes a claim that directly CONTRADICTS an
  existing tip (e.g. one says a place is open late, the other says it closes early).
- reason: one or two plain sentences explaining the judgement for a human
  moderator. If nothing is flagged, say briefly why it looks fine.

Be conservative: prefer false over true when uncertain. Freshers benefit from
more tips, so only flag genuinely redundant or contradictory submissions.`;

function buildPrompt(newTip: TipSummary, existing: TipSummary[]): string {
  const existingBlock = existing
    .map(
      (t, i) =>
        `${i + 1}. [id: ${t.id}] ${t.title}\n   ${t.content}${
          t.location ? `\n   (location: ${t.location})` : ""
        }`,
    )
    .join("\n\n");

  return `${SYSTEM_PROMPT}

=== NEW TIP ===
${newTip.title}
${newTip.content}${newTip.location ? `\n(location: ${newTip.location})` : ""}

=== EXISTING TIPS IN THIS CATEGORY (${existing.length}) ===
${existingBlock}`;
}

function clean(verdict: Partial<ModerationVerdict>): ModerationVerdict {
  const score = Number(verdict.similarity_score);

  return {
    // The model occasionally returns 0-100 or a stray string; clamp to 0..1.
    similarity_score: Number.isFinite(score)
      ? Math.min(1, Math.max(0, score > 1 ? score / 100 : score))
      : 0,
    duplicate: verdict.duplicate === true,
    conflict: verdict.conflict === true,
    reason:
      typeof verdict.reason === "string" && verdict.reason.trim()
        ? verdict.reason.trim()
        : "No explanation returned by the model.",
  };
}

/**
 * Ask Gemini whether `newTip` duplicates or contradicts anything in `existing`.
 *
 * Throws if the API key is missing or the call fails — callers decide whether
 * that should block tip submission (it shouldn't; see POST /api/tips).
 */
export async function moderateTip(
  newTip: TipSummary,
  existing: TipSummary[],
): Promise<ModerationVerdict> {
  // Nothing to compare against — the first tip in a category is always clean,
  // and skipping the call here saves quota on an easy case.
  if (existing.length === 0) {
    return {
      similarity_score: 0,
      duplicate: false,
      conflict: false,
      reason: "First tip in this category — nothing to compare against.",
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Missing GEMINI_API_KEY. Add it to .env.local (server-side only — do " +
        "NOT prefix it with NEXT_PUBLIC_). Get a free key at " +
        "https://aistudio.google.com/apikey",
    );
  }

  const res = await fetch(
    `${GEMINI_ENDPOINT}/${GEMINI_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: buildPrompt(newTip, existing.slice(0, MAX_COMPARISONS)) },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              similarity_score: { type: "NUMBER" },
              duplicate: { type: "BOOLEAN" },
              conflict: { type: "BOOLEAN" },
              reason: { type: "STRING" },
            },
            required: ["similarity_score", "duplicate", "conflict", "reason"],
          },
        },
      }),
    },
  );

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Gemini API ${res.status}: ${body.slice(0, 300)}`);
  }

  const payload = await res.json();
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (typeof text !== "string") {
    throw new Error("Gemini returned no text content");
  }

  try {
    return clean(JSON.parse(text));
  } catch {
    throw new Error(`Gemini returned unparseable JSON: ${text.slice(0, 300)}`);
  }
}
