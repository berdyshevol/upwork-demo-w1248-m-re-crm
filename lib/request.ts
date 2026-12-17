import { MAX_MESSAGE_CHARS, parseModelOutput } from "./ai";
import { qualifyRules } from "./qualify";
import type { Qualification } from "./types";

/** Validated body of POST /api/qualify and of each poll. */
export type QualifyInput = { message: string; load: Record<string, number> };

export function readQualifyInput(body: unknown): { ok: true; input: QualifyInput } | { ok: false; status: 400 | 413; error: string } {
  const b = (body && typeof body === "object" ? body : {}) as { message?: unknown; load?: unknown };
  const message = typeof b.message === "string" ? b.message : "";
  if (!message.trim()) return { ok: false, status: 400, error: "Paste a lead message first." };
  if (message.length > MAX_MESSAGE_CHARS) return { ok: false, status: 413, error: `Lead message is too long (max ${MAX_MESSAGE_CHARS} characters).` };
  const load: Record<string, number> = {};
  if (b.load && typeof b.load === "object") {
    for (const [k, v] of Object.entries(b.load as Record<string, unknown>).slice(0, 16)) {
      if (/^[a-z]{1,16}$/.test(k) && typeof v === "number" && v >= 0 && v < 1000) load[k] = Math.round(v);
    }
  }
  return { ok: true, input: { message, load } };
}

/**
 * Turns the model's raw text into the only thing the browser ever receives:
 * a structured Qualification. If the text is not a valid qualification (an
 * injected "write a poem", a refusal, junk), the deterministic result is
 * returned instead. The raw model text never leaves the server.
 */
export function finishQualification(raw: string, input: QualifyInput): { qualification: Qualification; parsed: boolean } {
  const base = qualifyRules(input.message, input.load);
  const q = parseModelOutput(raw, base);
  return q ? { qualification: q, parsed: true } : { qualification: base, parsed: false };
}
