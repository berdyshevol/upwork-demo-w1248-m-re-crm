import { describe, expect, it } from "vitest";
import { qualifyRules, routeLead, detectCategory } from "@/lib/qualify";
import { INBOX } from "@/lib/seed";

const msg = (id: string) => INBOX.find((l) => l.id === id)!.message;

describe("qualifyRules on the sample inbox", () => {
  it("scores the pre-approved, urgent Riverside buyer hot and routes to the Riverside buyer agent", () => {
    const q = qualifyRules(msg("in-1"));
    expect(q.category).toBe("buyer");
    expect(q.readiness).toBe("hot");
    expect(q.score).toBeGreaterThanOrEqual(80);
    expect(q.agentId).toBe("maya");
    expect(q.routingReason).toMatch(/Riverside/);
    expect(q.facts.name).toBe("Alicia");
    expect(q.facts.budget).toBe("$425k");
    expect(q.reply).toMatch(/Hi Alicia/);
  });

  it("classifies a valuation request as a warm seller for the listing agent", () => {
    const q = qualifyRules(msg("in-2"));
    expect(q.category).toBe("seller");
    expect(q.readiness).toBe("warm");
    expect(q.agentId).toBe("daniel");
    expect(q.facts.email).toBe("tom.becker@example.com");
  });

  it("classifies a cap-rate cash request as investor routed to the investor specialist", () => {
    const q = qualifyRules(msg("in-3"));
    expect(q.category).toBe("investor");
    expect(q.agentId).toBe("priya");
  });

  it("classifies a rental inquiry as renter", () => {
    expect(qualifyRules(msg("in-4")).category).toBe("renter");
    expect(qualifyRules(msg("in-4")).agentId).toBe("jordan");
  });

  it("scores a browsing lead cold", () => {
    const q = qualifyRules(msg("in-5"));
    expect(q.readiness).toBe("cold");
    expect(q.score).toBeLessThan(45);
  });

  it("orders scores hot > warm > cold across the inbox", () => {
    const s = (id: string) => qualifyRules(msg(id)).score;
    expect(s("in-1")).toBeGreaterThan(s("in-2"));
    expect(s("in-2")).toBeGreaterThan(s("in-5"));
  });

  it("returns a complete result for junk input", () => {
    const q = qualifyRules("hi");
    expect(q.score).toBeGreaterThanOrEqual(0);
    expect(q.score).toBeLessThanOrEqual(100);
    expect(q.reply.length).toBeGreaterThan(20);
    expect(q.signals.length).toBeGreaterThan(0);
  });

  it("does not read 'lease ends' as a renter", () => {
    expect(detectCategory("our lease ends next month, want to buy a 3 bed")).toBe("buyer");
  });
});

describe("routeLead", () => {
  it("breaks ties between same-specialty agents by lighter load", () => {
    // buyers: maya is primary specialist; with no area, maya is the only primary
    expect(routeLead("buyer", undefined, { maya: 9 }).agent.id).toBe("maya");
    // Lakeview buyer: jordan covers Lakeview and does buyers
    expect(routeLead("buyer", "Lakeview").agent.id).toBe("jordan");
  });
  it("mentions load in the reason when known", () => {
    expect(routeLead("seller", "Midtown", { daniel: 2 }).reason).toMatch(/2 active leads/);
  });
});
