import { describe, expect, it } from "vitest";
import { addLeadToPipeline, addNote, draftFollowUp, followUpDue, logFollowUp, moveContact } from "@/lib/crm";
import { qualifyRules } from "@/lib/qualify";
import { seedState } from "@/lib/seed";

describe("moveContact", () => {
  it("changes stage and appends a timeline event", () => {
    const s = moveContact(seedState(), "c-1", "Contacted", "10:00");
    const c = s.contacts.find((x) => x.id === "c-1")!;
    expect(c.stage).toBe("Contacted");
    expect(c.events.at(-1)!.text).toBe("Stage changed: New -> Contacted");
  });
  it("is a no-op for the same stage or unknown contact", () => {
    const s0 = seedState();
    expect(moveContact(s0, "c-1", "New")).toBe(s0);
    expect(moveContact(s0, "nope", "Offer")).toBe(s0);
  });
  it("opens a transaction file once when a card reaches Under contract", () => {
    const s0 = seedState();
    const s1 = moveContact(s0, "c-7", "Under contract", "10:00");
    expect(s1.deals.length).toBe(s0.deals.length + 1);
    const deal = s1.deals.at(-1)!;
    expect(deal.contactId).toBe("c-7");
    expect(deal.docs).toHaveLength(11);
    expect(deal.milestones.map((m) => m.key)).toEqual(["contract", "inspection", "appraisal", "financing", "closing"]);
    const back = moveContact(moveContact(s1, "c-7", "Offer"), "c-7", "Under contract");
    expect(back.deals.length).toBe(s1.deals.length);
  });
});

describe("follow-ups", () => {
  it("flags quiet contacts and clears the flag once a follow-up is sent", () => {
    const s0 = seedState();
    const omar = s0.contacts.find((c) => c.id === "c-3")!;
    expect(followUpDue(omar)).toBe(true);
    const s1 = logFollowUp(s0, "c-3", "Email", "Checking in", "09:00");
    const after = s1.contacts.find((c) => c.id === "c-3")!;
    expect(followUpDue(after)).toBe(false);
    expect(after.events.at(-1)!.text).toMatch(/Email sent \(simulated\): Checking in/);
  });
  it("drafts a different follow-up per stage", () => {
    const s = seedState();
    const c = s.contacts.find((x) => x.id === "c-1")!;
    const subjects = (["New", "Showing", "Offer", "Under contract"] as const).map((stage) => draftFollowUp({ ...c, stage }).subject);
    expect(new Set(subjects).size).toBe(4);
    expect(draftFollowUp(c).body).toMatch(/Hi Marcus/);
  });
  it("logs notes and ignores blank ones", () => {
    const s0 = seedState();
    expect(addNote(s0, "c-1", "   ")).toBe(s0);
    expect(addNote(s0, "c-1", "Called, voicemail").contacts[0].events.at(-1)!.text).toBe("Note: Called, voicemail");
  });
});

describe("addLeadToPipeline", () => {
  it("creates a New contact with lead + AI events and links the inbox item once", () => {
    const s0 = seedState();
    const lead = s0.inbox[0];
    const q = qualifyRules(lead.message);
    const { state, contactId } = addLeadToPipeline(s0, { leadId: lead.id, message: lead.message, source: lead.source, from: lead.from, q, qSource: "rules" });
    const c = state.contacts.find((x) => x.id === contactId)!;
    expect(c.stage).toBe("New");
    expect(c.agentId).toBe("maya");
    expect(c.events.map((e) => e.kind)).toEqual(["lead", "ai"]);
    expect(state.inbox[0].contactId).toBe(contactId);
    const again = addLeadToPipeline(state, { leadId: lead.id, message: lead.message, source: lead.source, q, qSource: "rules" });
    expect(again.state).toBe(state);
    expect(again.contactId).toBe(contactId);
  });
});
