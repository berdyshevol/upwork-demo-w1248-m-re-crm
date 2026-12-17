import { nowTime } from "./crm";
import type { Reminder } from "./transactions";
import type { DemoState, DocStatus, MilestoneKey } from "./types";

/** Pure transaction-file state transitions. */

const NEXT: Record<DocStatus, DocStatus> = { missing: "requested", requested: "collected", collected: "missing" };

export function setDocStatus(state: DemoState, dealId: string, docId: string, status?: DocStatus, time = nowTime()): DemoState {
  const seq = state.seq + 1;
  return {
    ...state,
    seq,
    deals: state.deals.map((d) => {
      if (d.id !== dealId) return d;
      const doc = d.docs.find((x) => x.id === docId);
      if (!doc) return d;
      const to = status ?? NEXT[doc.status];
      const text =
        to === "collected" ? `${doc.name} marked collected` : to === "requested" ? `${doc.name} requested from ${doc.party.toLowerCase()} (simulated email)` : `${doc.name} reset to missing`;
      return {
        ...d,
        docs: d.docs.map((x) => (x.id === docId ? { ...x, status: to } : x)),
        activity: [...d.activity, { id: `a-${seq}`, day: 0, time, kind: "doc", text }],
      };
    }),
  };
}

export function toggleMilestone(state: DemoState, dealId: string, key: MilestoneKey, time = nowTime()): DemoState {
  const seq = state.seq + 1;
  return {
    ...state,
    seq,
    deals: state.deals.map((d) => {
      if (d.id !== dealId) return d;
      const m = d.milestones.find((x) => x.key === key);
      if (!m) return d;
      return {
        ...d,
        milestones: d.milestones.map((x) => (x.key === key ? { ...x, done: !x.done } : x)),
        activity: [...d.activity, { id: `a-${seq}`, day: 0, time, kind: "stage", text: `${m.label} ${m.done ? "reopened" : "marked complete"}` }],
      };
    }),
  };
}

export function sendReminderNow(state: DemoState, dealId: string, r: Reminder, time = nowTime()): DemoState {
  const seq = state.seq + 1;
  return {
    ...state,
    seq,
    deals: state.deals.map((d) =>
      d.id === dealId
        ? { ...d, activity: [...d.activity, { id: `a-${seq}`, day: 0, time, kind: "reminder", text: `Reminder sent to ${r.to} via ${r.channel} (simulated): ${r.text}` }] }
        : d,
    ),
  };
}
