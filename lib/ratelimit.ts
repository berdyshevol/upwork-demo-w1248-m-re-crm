/**
 * Best-effort per-IP limit for starting shared-model jobs.
 *
 * This is deliberately an in-memory counter, which ADR 0001 says does not
 * hold across serverless instances: each instance counts on its own, so the
 * effective limit is looser than written. That is acceptable here only
 * because nothing a visitor sees depends on it, and the authoritative limits
 * (per-IP and global) live in the shared gateway in front of every demo.
 */
const WINDOW_MS = 60_000;
export const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

export function allow(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.size > 5000) hits.clear();
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

export function clientIp(req: Request): string {
  return req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}
