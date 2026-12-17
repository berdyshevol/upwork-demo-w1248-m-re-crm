import { agentById } from "./seed";
import { capitalize } from "./qualify";
import { dealFromContact } from "./transactions";
import type { Contact, DemoState, LeadSource, Qualification, QualificationSource, Stage, TimelineEvent } from "./types";
import { STAGES } from "./types";

/** Pure CRM state transitions. The UI dispatches these; tests call them directly. */

export const FOLLOW_UP_AFTER_DAYS = 3;

export function daysSinceTouch(c: Contact): number {
  return -c.lastTouchDay;
}

export const NOT_STATED = "Not stated";

export function known(v: string | undefined): v is string {
  return !!v && v.trim() !== "" && v !== NOT_STATED;
}

/** "Hi Marcus," or, for a lead that never gave a name, "Hi there,". */
export function greeting(c: Contact): string {
  return c.nameKnown === false ? "Hi there," : `Hi ${c.name.split(" ")[0]},`;
}

/** Display label for a lead with no name: channel plus whatever contact detail exists. */
export function namelessLabel(source: LeadSource, phone?: string, email?: string): string {
  const detail = phone || email;
  return detail ? `${source} lead (${detail})` : `${source} lead`;
}

export function followUpDue(c: Contact): boolean {
  return c.stage !== "Closed" && daysSinceTouch(c) >= FOLLOW_UP_AFTER_DAYS;
}

/** The next follow-up message for a contact, drafted from its stage and history. */
export function draftFollowUp(c: Contact): { channel: "Email" | "SMS"; subject: string; body: string } {
  const agent = agentById(c.agentId);
  const hi = greeting(c);
  const area = known(c.area) ? c.area : undefined;
  const budget = known(c.budget) ? c.budget : undefined;
  const sig = `\n\n${agent.name}\nHarborline Realty`;
  const quiet = daysSinceTouch(c);
  const lastShowing = [...c.events].reverse().find((e) => e.kind === "showing");
  switch (c.stage) {
    case "New":
      return {
        channel: c.source === "SMS" ? "SMS" : "Email",
        subject: `Your ${c.category === "seller" ? "home valuation" : area ? `${area} search` : "home search"}`,
        body: `${hi} this is ${agent.name.split(" ")[0]} from Harborline Realty. Thanks for reaching out${area ? ` about ${area}` : ""}${budget ? ` (${budget})` : ""}. ${c.category === "seller" ? "I can walk you through recent sales next to you and a pricing range." : "I've pulled a few matches you might like."} Do you have 15 minutes today or tomorrow for a quick call?${sig}`,
      };
    case "Contacted":
      return {
        channel: "Email",
        subject: quiet >= FOLLOW_UP_AFTER_DAYS ? `Checking in on your ${area ? `${area} ` : ""}plans` : area ? `Next step for ${area}` : "Next step",
        body: `${hi} ${quiet >= FOLLOW_UP_AFTER_DAYS ? `it's been ${quiet} days since we spoke, so I wanted to check in.` : "great talking with you."} ${c.category === "investor" ? "I have two properties with rent rolls that fit your criteria." : c.category === "seller" ? "Your market analysis is ready to review." : "New listings came up that match what you described."} Would you like to set up a time this week?${sig}`,
      };
    case "Showing":
      return {
        channel: "SMS",
        subject: "After the showing",
        body: `${hi} ${lastShowing ? `following up on the showing (${lastShowing.text.replace(/^Showing:\s*/, "")}). ` : ""}What stood out, and is there one you'd like to see again or write an offer on? I can pull comparable sales tonight.${sig}`,
      };
    case "Offer":
      return {
        channel: "Email",
        subject: "Offer status update",
        body: `${hi} quick update: the offer is with the listing agent and we expect a response within 24-48 hours. I'll call you the moment we hear back. In the meantime, keep your lender on standby for the appraisal order.${sig}`,
      };
    case "Under contract":
      return {
        channel: "Email",
        subject: "Under contract: what happens next",
        body: `${hi} congratulations on going under contract! Your transaction checklist is open. Next up are the inspection and appraisal, and I'll send reminders before every deadline so nothing slips.${sig}`,
      };
    case "Closed":
      return {
        channel: "Email",
        subject: "Thank you",
        body: `${hi} congratulations again on closing! If you know anyone thinking about buying or selling, I'd be grateful for an introduction. I'll check in on your one-month anniversary.${sig}`,
      };
  }
}

export function nowTime(d = new Date()): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function nextId(state: DemoState, prefix: string): [string, number] {
  const seq = state.seq + 1;
  return [`${prefix}-${seq}`, seq];
}

export function activeLoad(state: DemoState): Record<string, number> {
  const load: Record<string, number> = {};
  for (const c of state.contacts) if (c.stage !== "Closed") load[c.agentId] = (load[c.agentId] ?? 0) + 1;
  return load;
}

/** Moves a card. Logs the change on the timeline; reaching "Under contract" opens a transaction file. */
export function moveContact(state: DemoState, contactId: string, to: Stage, time = nowTime()): DemoState {
  const c = state.contacts.find((x) => x.id === contactId);
  if (!c || c.stage === to || !STAGES.includes(to)) return state;
  let seq = state.seq + 1;
  const evt: TimelineEvent = { id: `ev-${seq}`, day: 0, time, kind: "stage", text: `Stage changed: ${c.stage} -> ${to}` };
  const events: TimelineEvent[] = [...c.events, evt];
  let deals = state.deals;
  if (to === "Under contract" && !state.deals.some((d) => d.contactId === c.id)) {
    seq += 1;
    deals = [...deals, dealFromContact({ ...c, stage: to }, `d-${seq}`)];
    seq += 1;
    events.push({ id: `ev-${seq}`, day: 0, time, kind: "doc", text: "Transaction file opened: 11-document checklist and 5 deadlines scheduled" });
  }
  const contacts = state.contacts.map((x) => (x.id === c.id ? { ...x, stage: to, events } : x));
  return { ...state, contacts, deals, seq };
}

/** Logs a (simulated) sent follow-up: counts as a touch, so the "follow-up due" flag clears. */
export function logFollowUp(state: DemoState, contactId: string, channel: "Email" | "SMS", subject: string, time = nowTime()): DemoState {
  const [id, seq] = nextId(state, "ev");
  return {
    ...state,
    seq,
    contacts: state.contacts.map((c) =>
      c.id === contactId
        ? {
            ...c,
            lastTouchDay: 0,
            events: [...c.events, { id, day: 0, time, kind: channel === "SMS" ? "sms" : "email", text: `${channel} sent (simulated): ${subject}` }],
          }
        : c,
    ),
  };
}

export function addNote(state: DemoState, contactId: string, text: string, time = nowTime()): DemoState {
  const clean = text.trim().slice(0, 500);
  if (!clean) return state;
  const [id, seq] = nextId(state, "ev");
  return {
    ...state,
    seq,
    contacts: state.contacts.map((c) =>
      c.id === contactId ? { ...c, events: [...c.events, { id, day: 0, time, kind: "note", text: `Note: ${clean}` }] } : c,
    ),
  };
}

const SOURCE_LABEL: Record<QualificationSource, string> = {
  rules: "rules engine",
  "shared-ai": "AI (shared model)",
  byok: "AI (your key)",
};

/** Creates a pipeline contact from a qualified lead (New stage) and marks the inbox item as handled. */
export function addLeadToPipeline(
  state: DemoState,
  input: { leadId?: string; message: string; source: LeadSource; from?: string; q: Qualification; qSource: QualificationSource },
  time = nowTime(),
): { state: DemoState; contactId: string } {
  const existing = input.leadId ? state.inbox.find((l) => l.id === input.leadId)?.contactId : undefined;
  if (existing) return { state, contactId: existing };
  const seq = state.seq + 3;
  const id = `c-${seq}`;
  const agent = agentById(input.q.agentId);
  const fromLooksLikeName = input.from && /^[A-Za-z]/.test(input.from) ? input.from.trim() : undefined;
  const factName = input.q.facts.name;
  const phone = input.q.facts.phone ?? (input.from && /^\+?\d/.test(input.from) ? input.from.trim() : "");
  const email = input.q.facts.email ?? "";
  const realName =
    fromLooksLikeName && (!factName || fromLooksLikeName.includes(factName)) ? fromLooksLikeName : factName || fromLooksLikeName;
  const name = realName || namelessLabel(input.source, phone, email);
  const snippet = input.message.trim().replace(/\s+/g, " ").slice(0, 110);
  const contact: Contact = {
    id,
    name,
    nameKnown: !!realName,
    email,
    phone,
    category: input.q.category,
    readiness: input.q.readiness,
    score: input.q.score,
    stage: "New",
    agentId: agent.id,
    source: input.source,
    budget: input.q.facts.budget ?? NOT_STATED,
    area: input.q.facts.area ?? NOT_STATED,
    timeline: input.q.facts.timeline ?? NOT_STATED,
    financing: input.q.facts.financing ?? NOT_STATED,
    lastTouchDay: 0,
    events: [
      { id: `ev-${seq - 2}`, day: 0, time, kind: "lead", text: `Lead captured from ${input.source.toLowerCase()}: "${snippet}${input.message.length > 110 ? "..." : ""}"` },
      {
        id: `ev-${seq - 1}`,
        day: 0,
        time,
        kind: "ai",
        text: `${capitalize(SOURCE_LABEL[input.qSource])} scored ${input.q.score} (${input.q.readiness} ${input.q.category}), routed to ${agent.name}: ${input.q.routingReason}`,
      },
    ],
  };
  return {
    contactId: id,
    state: {
      ...state,
      seq,
      contacts: [contact, ...state.contacts],
      inbox: state.inbox.map((l) => (l.id === input.leadId ? { ...l, contactId: id } : l)),
    },
  };
}
