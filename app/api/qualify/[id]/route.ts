import { cookies } from "next/headers";
import { pollJob } from "@/lib/gateway";
import { HANDLE_COOKIE_PREFIX, isHandle, verifyCookie } from "@/lib/handle";
import { finishQualification, readQualifyInput } from "@/lib/request";

/**
 * One status check of a shared-model job. The browser posts the same
 * {message, load} it started with; only the browser holding the signed
 * cookie for that handle can poll (unknown handle -> 404, tampered -> 403).
 *
 * The raw model text is never returned: when the job is done the server
 * parses it into a Qualification, or substitutes the deterministic result
 * (`parsed: false`) if the text is not a valid qualification.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id: handle } = await ctx.params;
  const headers = { "cache-control": "no-store" };
  if (!isHandle(handle)) return Response.json({ status: "error", message: "Not found." }, { status: 404, headers });

  const input = readQualifyInput(await req.json().catch(() => null));
  if (!input.ok) return Response.json({ status: "error", message: input.error }, { status: input.status, headers });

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
  if (result.status === "running") return Response.json({ status: "running" }, { headers });
  jar.delete({ name, path: "/api/qualify" });
  if (result.status === "error") return Response.json({ status: "error", message: result.message }, { headers });
  const { qualification, parsed } = finishQualification(result.response, input.input);
  return Response.json({ status: "done", qualification, parsed }, { headers });
}
