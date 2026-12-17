import type { Contact, Deal, DealDoc, DocParty, Milestone, MilestoneKey } from "./types";

/**
 * Transaction coordination rules. Deterministic: given a deal and "today"
 * (always day 0) it derives deadline status and the reminder schedule.
 * The day offsets are typical contract periods, configurable per brokerage.
 */
export const MILESTONE_OFFSETS: { key: MilestoneKey; label: string; offset: number }[] = [
  { key: "contract", label: "Contract signed", offset: 0 },
  { key: "inspection", label: "Inspection deadline", offset: 10 },
  { key: "appraisal", label: "Appraisal due", offset: 21 },
  { key: "financing", label: "Financing contingency", offset: 30 },
  { key: "closing", label: "Closing", offset: 45 },
];

export function standardMilestones(contractDay: number): Milestone[] {
  return MILESTONE_OFFSETS.map((m) => ({ key: m.key, label: m.label, day: contractDay + m.offset, done: false }));
}

const DOC_TEMPLATE: { id: string; name: string; party: DocParty; offset: number }[] = [
  { id: "purchase", name: "Signed purchase agreement", party: "Agent", offset: 0 },
  { id: "preapproval", name: "Pre-approval letter", party: "Lender", offset: 0 },
  { id: "earnest", name: "Earnest money receipt", party: "Title", offset: 3 },
  { id: "disclosure", name: "Seller's property disclosure", party: "Seller", offset: 5 },
  { id: "inspection", name: "Home inspection report", party: "Inspector", offset: 9 },
  { id: "repair", name: "Repair request / addendum", party: "Buyer", offset: 11 },
  { id: "title", name: "Title commitment", party: "Title", offset: 20 },
  { id: "appraisal", name: "Appraisal report", party: "Appraiser", offset: 21 },
  { id: "insurance", name: "Homeowners insurance binder", party: "Buyer", offset: 25 },
  { id: "loancommit", name: "Loan commitment letter", party: "Lender", offset: 30 },
  { id: "cd", name: "Closing disclosure", party: "Lender", offset: 42 },
];

export function standardDocs(contractDay: number): DealDoc[] {
  return DOC_TEMPLATE.map((d) => ({ id: d.id, name: d.name, party: d.party, status: "missing", dueDay: contractDay + d.offset }));
}

export type MilestoneStatus = "done" | "overdue" | "due-soon" | "upcoming";

export function milestoneStatus(m: Milestone): MilestoneStatus {
  if (m.done) return "done";
  if (m.day < 0) return "overdue";
  if (m.day <= 3) return "due-soon";
  return "upcoming";
}

export function docProgress(deal: Deal): { collected: number; total: number; pct: number } {
  const collected = deal.docs.filter((d) => d.status === "collected").length;
  const total = deal.docs.length;
  return { collected, total, pct: total ? Math.round((collected / total) * 100) : 0 };
}

export function isDocOverdue(d: DealDoc): boolean {
  return d.status !== "collected" && d.dueDay < 0;
}

export interface Reminder {
  id: string;
  day: number;
  to: string;
  channel: "Email" | "SMS" | "Email + SMS";
  text: string;
  urgent: boolean;
}

/** Reminders the system would send in the next `windowDays` (today included), soonest first. */
export function upcomingReminders(deal: Deal, windowDays = 14): Reminder[] {
  const out: Reminder[] = [];
  for (const d of deal.docs) {
    if (d.status === "collected") continue;
    if (d.dueDay < 0) {
      out.push({
        id: `${deal.id}-doc-${d.id}`,
        day: 0,
        to: d.party,
        channel: "Email + SMS",
        text: `Overdue ${-d.dueDay}d: ${d.name}. Escalation to ${d.party.toLowerCase()} and agent.`,
        urgent: true,
      });
    } else {
      const day = Math.max(0, d.dueDay - 3);
      out.push({
        id: `${deal.id}-doc-${d.id}`,
        day,
        to: d.party,
        channel: "Email",
        text: `${d.name} due ${relDay(d.dueDay)}. Request upload from ${d.party.toLowerCase()}.`,
        urgent: d.dueDay <= 2,
      });
    }
  }
  for (const m of deal.milestones) {
    if (m.done || m.key === "contract") continue;
    if (m.day < 0) {
      out.push({
        id: `${deal.id}-ms-${m.key}`,
        day: 0,
        to: "Agent",
        channel: "Email + SMS",
        text: `${m.label} passed ${-m.day}d ago and is not marked done. Confirm extension or completion.`,
        urgent: true,
      });
    } else {
      out.push({
        id: `${deal.id}-ms-${m.key}`,
        day: Math.max(0, m.day - 3),
        to: `Client + agent`,
        channel: "Email + SMS",
        text: `${m.label} ${relDay(m.day)}. Heads-up to ${deal.clientName} and the agent.`,
        urgent: m.day <= 2,
      });
    }
  }
  return out
    .filter((r) => r.day <= windowDays)
    .sort((a, b) => a.day - b.day || Number(b.urgent) - Number(a.urgent) || a.id.localeCompare(b.id));
}

export function relDay(day: number): string {
  if (day === 0) return "today";
  if (day === 1) return "tomorrow";
  if (day === -1) return "yesterday";
  return day > 0 ? `in ${day} days` : `${-day} days ago`;
}

/** Opens a transaction file when a pipeline card reaches "Under contract". */
export function dealFromContact(c: Contact, id: string): Deal {
  return {
    id,
    contactId: c.id,
    address: c.area && c.area !== "Not stated" ? `New contract, ${c.area} (address to be confirmed)` : "New contract (address to be confirmed)",
    side: c.category === "seller" ? "Listing side" : "Buyer side",
    price: 0,
    clientName: c.name,
    agentId: c.agentId,
    lender: "To be confirmed",
    titleCo: "To be confirmed",
    milestones: standardMilestones(0).map((m) => ({ ...m, done: m.key === "contract" })),
    docs: standardDocs(0),
    activity: [],
  };
}
