/** Shared domain types. Every date is a whole-day offset from the demo's "today" (0 = today, -2 = two days ago). */

export type Category = "buyer" | "seller" | "renter" | "investor";
export type Readiness = "hot" | "warm" | "cold";
export type LeadSource = "Email" | "Web form" | "SMS" | "Listing portal";

export const STAGES = ["New", "Contacted", "Showing", "Offer", "Under contract", "Closed"] as const;
export type Stage = (typeof STAGES)[number];

export interface Agent {
  id: string;
  name: string;
  initials: string;
  focus: Category[];
  areas: string[];
  blurb: string;
}

export interface Qualification {
  score: number;
  category: Category;
  readiness: Readiness;
  agentId: string;
  routingReason: string;
  reply: string;
  signals: string[];
  summary: string;
  /** Extracted facts, used to fill the contact card. */
  facts: { name?: string; budget?: string; area?: string; timeline?: string; financing?: string; phone?: string; email?: string };
}

export type QualificationSource = "rules" | "shared-ai" | "byok";

export interface InboxLead {
  id: string;
  source: LeadSource;
  from: string;
  receivedDay: number;
  receivedTime: string;
  message: string;
  /** Contact id once the lead has been qualified and added to the pipeline. */
  contactId?: string;
}

export type EventKind = "lead" | "ai" | "email" | "sms" | "call" | "showing" | "stage" | "note" | "doc" | "reminder";

export interface TimelineEvent {
  id: string;
  day: number;
  time: string;
  kind: EventKind;
  text: string;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  category: Category;
  readiness: Readiness;
  score: number;
  stage: Stage;
  agentId: string;
  source: LeadSource;
  budget: string;
  area: string;
  timeline: string;
  financing: string;
  /** Day of the last two-way touch (call, email, showing). Drives "follow-up due". */
  lastTouchDay: number;
  /** False when the lead gave no name; `name` is then a label like "SMS lead (555-0142)". */
  nameKnown?: boolean;
  events: TimelineEvent[];
}

export type DocStatus = "collected" | "requested" | "missing";
export type DocParty = "Buyer" | "Seller" | "Lender" | "Title" | "Agent" | "Inspector" | "Appraiser";

export interface DealDoc {
  id: string;
  name: string;
  party: DocParty;
  status: DocStatus;
  dueDay: number;
}

export type MilestoneKey = "contract" | "inspection" | "appraisal" | "financing" | "closing";

export interface Milestone {
  key: MilestoneKey;
  label: string;
  day: number;
  done: boolean;
}

export interface Deal {
  id: string;
  contactId?: string;
  address: string;
  side: "Buyer side" | "Listing side";
  price: number;
  clientName: string;
  agentId: string;
  lender: string;
  titleCo: string;
  milestones: Milestone[];
  docs: DealDoc[];
  activity: TimelineEvent[];
}

export interface DemoState {
  version: number;
  inbox: InboxLead[];
  contacts: Contact[];
  deals: Deal[];
  seq: number;
}
