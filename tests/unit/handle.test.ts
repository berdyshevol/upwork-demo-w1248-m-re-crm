import { describe, expect, it } from "vitest";
import { cookieValue, isHandle, newHandle, verifyCookie } from "@/lib/handle";

const SECRET = "test-signing-key";

describe("answer handles", () => {
  it("are random UUIDs, not the gateway's job ids", () => {
    const a = newHandle();
    expect(isHandle(a)).toBe(true);
    expect(a).not.toBe(newHandle());
    expect(isHandle("156")).toBe(false);
  });

  it("verify only with the cookie issued for that handle", () => {
    const h = newHandle();
    expect(verifyCookie(SECRET, h, cookieValue(SECRET, h, "156"))).toEqual({ ok: true, jobId: "156" });
  });

  it("missing cookie -> 404", () => {
    expect(verifyCookie(SECRET, newHandle(), undefined)).toEqual({ ok: false, status: 404 });
  });

  it("a cookie for another handle, a swapped job id or another key -> 403", () => {
    const mine = newHandle();
    const theirs = newHandle();
    const mineCookie = cookieValue(SECRET, mine, "156");
    expect(verifyCookie(SECRET, theirs, mineCookie)).toEqual({ ok: false, status: 403 });
    const sig = mineCookie.split(".")[1];
    expect(verifyCookie(SECRET, mine, `157.${sig}`)).toEqual({ ok: false, status: 403 });
    expect(verifyCookie(SECRET, mine, cookieValue("other-key", mine, "156"))).toEqual({ ok: false, status: 403 });
    expect(verifyCookie(SECRET, mine, "156")).toEqual({ ok: false, status: 403 });
  });
});
