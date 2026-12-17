import type { Agent, Contact, Deal, DemoState, InboxLead } from "./types";
import { standardDocs, standardMilestones } from "./transactions";

/**
 * SAMPLE DATA. Harborline Realty is a fictional brokerage; every person,
 * phone number, email and address below is synthetic.
 */
export const BROKERAGE = "Harborline Realty";

export const AGENTS: Agent[] = [
  {
    id: "maya",
    name: "Maya Torres",
    initials: "MT",
    focus: ["buyer"],
    areas: ["Riverside", "Oak Park"],
    blurb: "Buyers, first-time and move-up",
  },
  {
    id: "daniel",
    name: "Daniel Reyes",
    initials: "DR",
    focus: ["seller"],
    areas: ["Lakeview", "Midtown"],
    blurb: "Listings and pricing strategy",
  },
  {
    id: "priya",
    name: "Priya Shah",
    initials: "PS",
    focus: ["investor"],
    areas: ["Midtown", "Westbank"],
    blurb: "Investors, multifamily, 1031s",
  },
  {
    id: "jordan",
    name: "Jordan Ellis",
    initials: "JE",
    focus: ["renter", "buyer"],
    areas: ["Westbank", "Lakeview"],
    blurb: "Rentals, relocation, buyers",
  },
];

export const AREAS = ["Riverside", "Oak Park", "Lakeview", "Midtown", "Westbank"];

export function agentById(id: string): Agent {
  return AGENTS.find((a) => a.id === id) ?? AGENTS[0];
}

export const INBOX: InboxLead[] = [
  {
    id: "in-1",
    source: "Web form",
    from: "Alicia Moreno",
    receivedDay: 0,
    receivedTime: "08:12",
    message:
      "Hi, I'm Alicia. My husband and I are pre-approved for $425k and want a 3 bed in Riverside with a yard. Our lease ends next month so we need to move fast. Can we see homes this weekend? 555-0142",
  },
  {
    id: "in-2",
    source: "Email",
    from: "Tom Becker",
    receivedDay: 0,
    receivedTime: "07:40",
    message:
      "Hello, we are thinking about selling our house in Lakeview sometime this spring. What do you think it's worth? It's a 4 bed, 2 bath, renovated kitchen. tom.becker@example.com",
  },
  {
    id: "in-3",
    source: "SMS",
    from: "+1 555-0177",
    receivedDay: 0,
    receivedTime: "06:55",
    message: "looking for a duplex or small multifamily in midtown, cash buyer, want 7%+ cap rate. send me anything off market",
  },
  {
    id: "in-4",
    source: "Listing portal",
    from: "Kevin Liu",
    receivedDay: -1,
    receivedTime: "21:03",
    message: "Is the 2 bed apartment on Elm St still available to rent? Need something by the 1st, budget around $1,600/mo.",
  },
  {
    id: "in-5",
    source: "Web form",
    from: "Rachel Owens",
    receivedDay: -1,
    receivedTime: "16:20",
    message: "Just browsing for now, maybe buying next year. Curious what's out there in Oak Park.",
  },
];

let n = 0;
const ev = (day: number, time: string, kind: Contact["events"][number]["kind"], text: string) => ({
  id: `seed-ev-${++n}`,
  day,
  time,
  kind,
  text,
});

export function seedContacts(): Contact[] {
  n = 0;
  return [
    {
      id: "c-1",
      name: "Marcus Hale",
      email: "marcus.hale@example.com",
      phone: "555-0101",
      category: "buyer",
      readiness: "hot",
      score: 84,
      stage: "New",
      agentId: "maya",
      source: "Web form",
      budget: "$380k",
      area: "Oak Park",
      timeline: "Within 30 days",
      financing: "Pre-approved",
      lastTouchDay: -1,
      events: [
        ev(-1, "10:05", "lead", "Lead captured from web form: 'pre-approved, 2-3 bed in Oak Park, moving for work next month'"),
        ev(-1, "10:05", "ai", "AI scored 84 (hot buyer), routed to Maya Torres: buyer specialist covering Oak Park"),
      ],
    },
    {
      id: "c-2",
      name: "Grace Kim",
      email: "grace.kim@example.com",
      phone: "555-0102",
      category: "seller",
      readiness: "warm",
      score: 63,
      stage: "New",
      agentId: "daniel",
      source: "Email",
      budget: "Est. $510k home",
      area: "Midtown",
      timeline: "2-3 months",
      financing: "n/a (seller)",
      lastTouchDay: -2,
      events: [
        ev(-2, "14:30", "lead", "Lead captured from email: asking for a valuation before listing"),
        ev(-2, "14:31", "ai", "AI scored 63 (warm seller), routed to Daniel Reyes: listing specialist for Midtown"),
      ],
    },
    {
      id: "c-3",
      name: "Omar Haddad",
      email: "omar.h@example.com",
      phone: "555-0103",
      category: "investor",
      readiness: "warm",
      score: 66,
      stage: "Contacted",
      agentId: "priya",
      source: "Listing portal",
      budget: "$600k",
      area: "Westbank",
      timeline: "1-3 months",
      financing: "Cash + DSCR loan",
      lastTouchDay: -5,
      events: [
        ev(-7, "09:12", "lead", "Lead captured from listing portal: fourplex inquiry"),
        ev(-7, "09:13", "ai", "AI scored 66 (warm investor), routed to Priya Shah: multifamily, Westbank"),
        ev(-5, "11:00", "call", "Call: wants 4-6 units, rent rolls required before showing"),
      ],
    },
    {
      id: "c-4",
      name: "Hannah Brooks",
      email: "hannah.b@example.com",
      phone: "555-0104",
      category: "buyer",
      readiness: "hot",
      score: 79,
      stage: "Contacted",
      agentId: "jordan",
      source: "SMS",
      budget: "$300k",
      area: "Lakeview",
      timeline: "ASAP (relocating)",
      financing: "Pre-approval in progress",
      lastTouchDay: -1,
      events: [
        ev(-3, "18:40", "lead", "Lead captured from SMS: relocating from out of state"),
        ev(-3, "18:41", "ai", "AI scored 79 (hot buyer), routed to Jordan Ellis: relocation, Lakeview"),
        ev(-1, "12:15", "email", "Email: sent 6 Lakeview listings under $300k"),
      ],
    },
    {
      id: "c-5",
      name: "Luis Fernandez",
      email: "luis.f@example.com",
      phone: "555-0105",
      category: "buyer",
      readiness: "hot",
      score: 88,
      stage: "Showing",
      agentId: "maya",
      source: "Web form",
      budget: "$450k",
      area: "Riverside",
      timeline: "Within 30 days",
      financing: "Pre-approved",
      lastTouchDay: -4,
      events: [
        ev(-12, "08:30", "lead", "Lead captured from web form"),
        ev(-12, "08:31", "ai", "AI scored 88 (hot buyer), routed to Maya Torres"),
        ev(-10, "13:00", "call", "Call: needs 3 bed, garage, near the river trail"),
        ev(-4, "16:00", "showing", "Showing: 3 homes in Riverside, liked 218 Willow Ct"),
      ],
    },
    {
      id: "c-6",
      name: "Nina Patel",
      email: "nina.p@example.com",
      phone: "555-0106",
      category: "renter",
      readiness: "warm",
      score: 58,
      stage: "Showing",
      agentId: "jordan",
      source: "Listing portal",
      budget: "$1,800/mo",
      area: "Westbank",
      timeline: "Next month",
      financing: "Income verified",
      lastTouchDay: -2,
      events: [
        ev(-6, "19:20", "lead", "Lead captured from listing portal: 2 bed rental"),
        ev(-6, "19:21", "ai", "AI scored 58 (warm renter), routed to Jordan Ellis"),
        ev(-2, "17:30", "showing", "Showing: 2 units on Harbor St"),
      ],
    },
    {
      id: "c-7",
      name: "Ben Carter",
      email: "ben.c@example.com",
      phone: "555-0107",
      category: "buyer",
      readiness: "hot",
      score: 91,
      stage: "Offer",
      agentId: "maya",
      source: "Email",
      budget: "$520k",
      area: "Oak Park",
      timeline: "Now",
      financing: "Pre-approved",
      lastTouchDay: -1,
      events: [
        ev(-20, "10:00", "lead", "Lead captured from email"),
        ev(-20, "10:01", "ai", "AI scored 91 (hot buyer), routed to Maya Torres"),
        ev(-9, "15:00", "showing", "Showing: 41 Chestnut Ave"),
        ev(-1, "20:10", "stage", "Stage changed: Showing -> Offer. Offer $505k submitted on 41 Chestnut Ave"),
      ],
    },
    {
      id: "c-8",
      name: "Sofia Alvarez",
      email: "sofia.a@example.com",
      phone: "555-0108",
      category: "buyer",
      readiness: "hot",
      score: 86,
      stage: "Under contract",
      agentId: "maya",
      source: "Web form",
      budget: "$415k",
      area: "Riverside",
      timeline: "Closing in 5 weeks",
      financing: "Conventional, 10% down",
      lastTouchDay: -1,
      events: [
        ev(-30, "09:00", "lead", "Lead captured from web form"),
        ev(-30, "09:01", "ai", "AI scored 86 (hot buyer), routed to Maya Torres"),
        ev(-12, "18:00", "stage", "Stage changed: Offer -> Under contract. 1420 Magnolia Ave accepted at $408k"),
        ev(-1, "11:30", "doc", "Inspection report uploaded"),
      ],
    },
    {
      id: "c-9",
      name: "Derek & Amy Walsh",
      email: "walsh.family@example.com",
      phone: "555-0109",
      category: "seller",
      readiness: "hot",
      score: 82,
      stage: "Under contract",
      agentId: "daniel",
      source: "Email",
      budget: "Listed $629k",
      area: "Lakeview",
      timeline: "Closing in 3 weeks",
      financing: "Buyer: FHA",
      lastTouchDay: -3,
      events: [
        ev(-45, "12:00", "lead", "Lead captured from email: listing request"),
        ev(-24, "09:00", "stage", "Stage changed: Offer -> Under contract. 77 Lakeshore Dr under contract at $615k"),
        ev(-3, "10:00", "call", "Call: appraisal scheduled, sellers asked about move-out date"),
      ],
    },
    {
      id: "c-10",
      name: "Ivy Chen",
      email: "ivy.c@example.com",
      phone: "555-0110",
      category: "buyer",
      readiness: "hot",
      score: 90,
      stage: "Closed",
      agentId: "jordan",
      source: "SMS",
      budget: "$295k",
      area: "Westbank",
      timeline: "Closed",
      financing: "FHA",
      lastTouchDay: -8,
      events: [
        ev(-60, "08:00", "lead", "Lead captured from SMS"),
        ev(-8, "14:00", "stage", "Stage changed: Under contract -> Closed. Keys handed over"),
      ],
    },
  ];
}

export function seedDeals(): Deal[] {
  return [
    {
      id: "d-1",
      contactId: "c-8",
      address: "1420 Magnolia Ave, Riverside",
      side: "Buyer side",
      price: 408000,
      clientName: "Sofia Alvarez",
      agentId: "maya",
      lender: "Northgate Home Lending (sample)",
      titleCo: "Bayou Title Services (sample)",
      milestones: standardMilestones(-12).map((m) => ({ ...m, done: m.day < 0 })),
      docs: standardDocs(-12).map((d) => {
        const collected = ["purchase", "earnest", "preapproval", "disclosure", "inspection"];
        const requested = ["repair", "insurance"];
        return {
          ...d,
          status: collected.includes(d.id) ? "collected" : requested.includes(d.id) ? "requested" : "missing",
        };
      }),
      activity: [
        { id: "a-1", day: -12, time: "18:00", kind: "doc", text: "Purchase agreement signed by both parties" },
        { id: "a-2", day: -10, time: "09:30", kind: "doc", text: "Earnest money receipt received from title company" },
        { id: "a-3", day: -1, time: "11:30", kind: "doc", text: "Inspection report uploaded by inspector" },
      ],
    },
    {
      id: "d-2",
      contactId: "c-9",
      address: "77 Lakeshore Dr, Lakeview",
      side: "Listing side",
      price: 615000,
      clientName: "Derek & Amy Walsh",
      agentId: "daniel",
      lender: "Buyer's lender: Coastline Mortgage (sample)",
      titleCo: "Bayou Title Services (sample)",
      milestones: standardMilestones(-24).map((m) => ({ ...m, done: m.day < 0 && m.key !== "appraisal" })),
      docs: standardDocs(-24).map((d) => {
        const missing = ["appraisal", "loancommit", "cd"];
        return { ...d, status: missing.includes(d.id) ? (d.id === "appraisal" ? "requested" : "missing") : "collected" };
      }),
      activity: [
        { id: "a-4", day: -24, time: "09:00", kind: "doc", text: "Purchase agreement signed" },
        { id: "a-5", day: -15, time: "15:00", kind: "doc", text: "Inspection complete, repair addendum signed" },
        { id: "a-6", day: -3, time: "10:00", kind: "reminder", text: "Reminder sent to buyer's lender: appraisal report due (simulated)" },
      ],
    },
  ];
}

export const STATE_VERSION = 3;

export function seedState(): DemoState {
  return {
    version: STATE_VERSION,
    inbox: INBOX.map((l) => ({ ...l })),
    contacts: seedContacts(),
    deals: seedDeals(),
    seq: 100,
  };
}
