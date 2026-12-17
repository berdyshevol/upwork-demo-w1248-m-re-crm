import { cookies } from "next/headers";
import { buildPrompt } from "@/lib/ai";
import { createJob } from "@/lib/gateway";
import { cookieValue, HANDLE_COOKIE_PREFIX, HANDLE_TTL_SECONDS, newHandle } from "@/lib/handle";
import { allow, clientIp } from "@/lib/ratelimit";
import { readQualifyInput } from "@/lib/request";

/**
 * Starts a no-key qualification on the author's shared model. The prompt is
 * built here from the lead text (length-capped), so this route is not a
 * generic relay, and the poll route returns only structured fields. Stores
 * nothing visitor-visible on the server: the browser gets a random handle
 * and the gateway job id travels in a signed httpOnly cookie (lib/handle.ts).
 */
export async function POST(req: Request) {
  const parsed = readQualifyInput(await req.json().catch(() => null));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: parsed.status });

  const secret = process.env.DEMO_HANDLE_SECRET;
  const base = secret ? process.env.DEMO_LLM_URL : undefined;
  if (!base) return Response.json({ error: "Shared model is not configured on this deploy.", reason: "off" }, { status: 503 });
  if (!allow(clientIp(req))) {
    return Response.json({ error: "Too many requests, try again in a minute.", reason: "rate_limited" }, { status: 429 });
  }

  const result = await createJob(base, buildPrompt(parsed.input.message, parsed.input.load));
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
