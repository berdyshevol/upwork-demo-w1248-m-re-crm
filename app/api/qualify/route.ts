import { cookies } from "next/headers";
import { buildPrompt, MAX_MESSAGE_CHARS } from "@/lib/ai";
import { createJob } from "@/lib/gateway";
import { cookieValue, HANDLE_COOKIE_PREFIX, HANDLE_TTL_SECONDS, newHandle } from "@/lib/handle";

/**
 * Starts a no-key qualification on the author's shared model. The prompt is
 * built here from the lead text, so this route cannot be used as a generic
 * relay. Stores nothing on the server: the browser gets a random handle and
 * the gateway job id travels in a signed httpOnly cookie (lib/handle.ts).
 */
export async function POST(req: Request) {
  let message = "";
  let load: Record<string, number> = {};
  try {
    const body = (await req.json()) as { message?: unknown; load?: unknown };
    message = typeof body.message === "string" ? body.message : "";
    if (body.load && typeof body.load === "object") {
      for (const [k, v] of Object.entries(body.load as Record<string, unknown>)) {
        if (/^[a-z]{1,16}$/.test(k) && typeof v === "number" && v >= 0 && v < 1000) load[k] = Math.round(v);
      }
    }
  } catch {
    load = {};
  }
  if (!message.trim()) return Response.json({ error: "Paste a lead message first." }, { status: 400 });
  if (message.length > MAX_MESSAGE_CHARS) return Response.json({ error: "Lead message is too long." }, { status: 413 });

  const secret = process.env.DEMO_HANDLE_SECRET;
  const base = secret ? process.env.DEMO_LLM_URL : undefined;
  const result = await createJob(base, buildPrompt(message, load));
  if (!result.ok) {
    const status = result.reason === "off" ? 503 : result.reason === "rate_limited" ? 429 : 502;
    return Response.json({ error: result.message, reason: result.reason }, { status });
  }
  const handle = newHandle();
  (await cookies()).set(`${HANDLE_COOKIE_PREFIX}${handle}`, cookieValue(secret!, handle, result.id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/qualify",
    maxAge: HANDLE_TTL_SECONDS,
  });
  return Response.json({ id: handle });
}
