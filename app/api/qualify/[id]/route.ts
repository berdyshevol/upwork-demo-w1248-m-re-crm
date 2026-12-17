import { cookies } from "next/headers";
import { pollJob } from "@/lib/gateway";
import { HANDLE_COOKIE_PREFIX, isHandle, verifyCookie } from "@/lib/handle";

/**
 * One status check of a shared-model job; the browser polls this with the
 * handle it got from POST /api/qualify. Only the browser holding the signed
 * cookie for that handle can read the answer: unknown handle -> 404,
 * tampered cookie -> 403.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id: handle } = await ctx.params;
  const headers = { "cache-control": "no-store" };
  if (!isHandle(handle)) return Response.json({ status: "error", message: "Not found." }, { status: 404, headers });

  const jar = await cookies();
  const name = `${HANDLE_COOKIE_PREFIX}${handle}`;
  const value = jar.get(name)?.value;
  if (!value) return Response.json({ status: "error", message: "Not found." }, { status: 404, headers });

  const secret = process.env.DEMO_HANDLE_SECRET;
  if (!secret) return Response.json({ status: "error", message: "Shared model is off." }, { status: 503, headers });

  const verified = verifyCookie(secret, handle, value);
  if (!verified.ok) {
    return Response.json({ status: "error", message: verified.status === 403 ? "Forbidden." : "Not found." }, { status: verified.status, headers });
  }

  const result = await pollJob(process.env.DEMO_LLM_URL, verified.jobId);
  if (result.status !== "running") jar.delete({ name, path: "/api/qualify" });
  return Response.json(result, { headers });
}
