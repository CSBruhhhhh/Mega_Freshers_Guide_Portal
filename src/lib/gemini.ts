/**
 * Minimal Gemini REST client shared by moderation and the guide.
 *
 * Server-only: it reads GEMINI_API_KEY, which must never get a NEXT_PUBLIC_
 * prefix. No SDK on purpose — one fetch is all either caller needs.
 */

// gemini-2.5-flash is closed to new API keys; the API itself points new
// projects at 3.6-flash. Override with GEMINI_MODEL if you need another.
const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.6-flash";
const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export type GeminiTurn = { role: "user" | "model"; text: string };

/** Thrown when the key is missing, so callers can tell misconfiguration from an outage. */
export class GeminiConfigError extends Error {}

/**
 * Runs one generateContent call constrained to `schema` and returns the parsed
 * JSON. Throws on a missing key, a non-2xx response, or unparseable output.
 */
export async function generateJson(opts: {
  system?: string;
  turns: GeminiTurn[];
  schema: Record<string, unknown>;
  temperature?: number;
}): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiConfigError(
      "Missing GEMINI_API_KEY. Add it to .env.local (server-side only — do " +
        "NOT prefix it with NEXT_PUBLIC_). Get a free key at " +
        "https://aistudio.google.com/apikey",
    );
  }

  const request = () =>
    fetch(`${GEMINI_ENDPOINT}/${GEMINI_MODEL}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        ...(opts.system
          ? { systemInstruction: { parts: [{ text: opts.system }] } }
          : {}),
        contents: opts.turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
        generationConfig: {
          temperature: opts.temperature ?? 0,
          responseMimeType: "application/json",
          responseSchema: opts.schema,
        },
      }),
    });

  let res = await request();
  // The free tier regularly answers 503 "high demand" (and 429 under bursts)
  // for a second or two. One delayed retry clears most of them.
  if (res.status === 503 || res.status === 429) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    res = await request();
  }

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
    return JSON.parse(text);
  } catch {
    throw new Error(`Gemini returned unparseable JSON: ${text.slice(0, 300)}`);
  }
}
