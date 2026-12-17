import { describe, expect, it } from "vitest";
import { addLeadToPipeline, draftFollowUp, moveContact } from "@/lib/crm";
import { detectFinancing, qualifyRules, routeLead } from "@/lib/qualify";
import { seedState } from "@/lib/seed";
import { STAGES } from "@/lib/types";

function addNameless(message: string, from: string, source: "SMS" | "Web form" = "SMS") {
  const s0 = seedState();
  const q = qualifyRules(message);
  return addLeadToPipeline(s0, { message, source, from, q, qSource: "rules" });
}

describe("a lead that never gave a name", () => {
  const sms = seedState().inbox.find((l) => l.id === "in-3")!;

  it("is labelled by channel and phone, not 'New lead'", () => {
    const { state, contactId } = addNameless(sms.message, sms.from);
    const c = state.contacts.find((x) => x.id === contactId)!;
    expect(c.name).toBe("SMS lead (+1 555-0177)");
    expect(c.nameKnown).toBe(false);
    expect(c.phone).toBe("+1 555-0177");
  });

  it("gets a neutral greeting and no 'Not stated' in any stage's follow-up", () => {
    const { state, contactId } = addNameless("send me anything you have", "");
    let s = state;
    for (const stage of STAGES) {
      s = moveContact(s, contactId, stage);
      const c = s.contacts.find((x) => x.id === contactId)!;
      const d = draftFollowUp(c);
      expect(d.body.startsWith("Hi there,")).toBe(true);
      expect(d.body + d.subject).not.toMatch(/Not stated|Hi New|Hi SMS|lead \(/);
    }
  });

  it("falls back to an email or just the channel when there is no phone", () => {
    expect(addNameless("hello, email me at a.b@example.com", "", "Web form").state.contacts[0].name).toBe("Web form lead (a.b@example.com)");
    expect(addNameless("hello", "", "Web form").state.contacts[0].name).toBe("Web form lead");
  });

  it("opens a deal named by area, never by the placeholder", () => {
    const { state, contactId } = addNameless(sms.message, sms.from);
    const deal = moveContact(state, contactId, "Under contract").deals.at(-1)!;
    expect(deal.address).toBe("New contract, Midtown (address to be confirmed)");
    const unknownArea = addNameless("hello", "", "Web form");
    const d2 = moveContact(unknownArea.state, unknownArea.contactId, "Under contract").deals.at(-1)!;
    expect(d2.address).toBe("New contract (address to be confirmed)");
  });

  it("keeps a real name when the message gives one", () => {
    const { state, contactId } = addNameless("Hi, I'm Dana Fox, pre-approved for $350k", "+1 555-0123");
    const c = state.contacts.find((x) => x.id === contactId)!;
    expect(c.name).toBe("Dana Fox");
    expect(draftFollowUp(c).body.startsWith("Hi Dana,")).toBe(true);
  });
});

describe("small wording fixes", () => {
  it("pluralises the active-lead count", () => {
    expect(routeLead("seller", "Midtown", { daniel: 1 }).reason).toMatch(/1 active lead$/);
    expect(routeLead("seller", "Midtown", { daniel: 2 }).reason).toMatch(/2 active leads$/);
  });
  it("does not treat 'cash flow' or 'cash-on-cash' as a cash buyer", () => {
    expect(detectFinancing("looking for positive cash flow duplex", "investor")).toBeUndefined();
    expect(detectFinancing("want 10% cash-on-cash return", "investor")).toBeUndefined();
    expect(detectFinancing("cash buyer, can close fast", "investor")?.label).toBe("Cash");
    expect(detectFinancing("paying in cash", "buyer")?.label).toBe("Cash");
  });
});
