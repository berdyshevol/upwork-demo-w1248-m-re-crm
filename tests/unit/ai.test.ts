import { describe, expect, it } from "vitest";
import { buildPrompt, parseModelOutput } from "@/lib/ai";
import { qualifyRules } from "@/lib/qualify";

const base = qualifyRules("pre-approved for $400k, want a 3 bed in Oak Park asap 555-0100");
const good = {
  score: 91.6,
  category: "Buyer",
  readiness: "hot",
  agent_id: "maya",
  routing_reason: "Buyer specialist covering Oak Park",
  summary: "Hot buyer.",
  signals: ["Pre-approved", "ASAP"],
  facts: { name: "Sam", budget: "$400k", area: "Oak Park" },
  reply: "Hi Sam, ...",
};

describe("parseModelOutput", () => {
  it("accepts JSON wrapped in prose or fences and clamps/normalises", () => {
    const q = parseModelOutput("```json\n" + JSON.stringify(good) + "\n```", base)!;
    expect(q.score).toBe(92);
    expect(q.category).toBe("buyer");
    expect(q.agentId).toBe("maya");
    expect(q.facts.name).toBe("Sam");
    expect(q.facts.phone).toBe(base.facts.phone);
  });
  it("rejects non-JSON and missing required fields", () => {
    expect(parseModelOutput("sorry, I cannot", base)).toBeNull();
    expect(parseModelOutput(JSON.stringify({ ...good, category: "landlord" }), base)).toBeNull();
    expect(parseModelOutput(JSON.stringify({ ...good, reply: "" }), base)).toBeNull();
  });
  it("falls back to the rules agent for an unknown agent id and derives readiness", () => {
    const q = parseModelOutput(JSON.stringify({ ...good, agent_id: "ghost", readiness: "lukewarm", score: 150 }), base)!;
    expect(q.agentId).toBe(base.agentId);
    expect(q.score).toBe(100);
    expect(q.readiness).toBe("hot");
  });
});

describe("buildPrompt", () => {
  it("includes the roster with loads and the lead text, and truncates long input", () => {
    const p = buildPrompt("x".repeat(5000), { maya: 3 });
    expect(p).toMatch(/id "maya".*Active leads: 3/);
    expect(p.length).toBeLessThan(5000);
  });
});
