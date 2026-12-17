"use client";

import Link from "next/link";
import { followUpDue } from "@/lib/crm";
import { isDocOverdue, milestoneStatus, upcomingReminders } from "@/lib/transactions";
import { useDemo } from "./DemoProvider";
import { Card } from "./ui";

export function OverviewView() {
  const { state } = useDemo();
  const newLeads = state.inbox.filter((l) => !l.contactId).length;
  const active = state.contacts.filter((c) => c.stage !== "Closed");
  const hot = active.filter((c) => c.readiness === "hot").length;
  const due = active.filter(followUpDue).length;
  const deadlinesWeek = state.deals.flatMap((d) => d.milestones).filter((m) => !m.done && m.day >= 0 && m.day <= 7).length;
  const attention = state.deals.reduce(
    (n, d) => n + d.milestones.filter((m) => milestoneStatus(m) === "overdue").length + d.docs.filter(isDocOverdue).length,
    0,
  );
  const reminders = state.deals.reduce((n, d) => n + upcomingReminders(d, 7).length, 0);

  const features = [
    {
      n: "1",
      href: "/leads",
      title: "AI lead qualification",
      text: "Paste any email, web-form or SMS lead. The model scores it 0-100, labels buyer / seller / renter / investor and hot / warm / cold, routes it to the right agent with a reason, and drafts the first reply.",
      stats: [
        [String(newLeads), "new leads in inbox"],
        [String(hot), "hot leads active"],
      ],
      cta: "Qualify a lead",
      accent: "from-indigo-500 to-indigo-700",
    },
    {
      n: "2",
      href: "/pipeline",
      title: "Intelligent CRM",
      text: "Pipeline from New to Closed. Every contact has an interaction timeline; moving a card logs itself, flags quiet contacts and re-drafts the follow-up for the new stage.",
      stats: [
        [String(active.length), "active contacts"],
        [String(due), "follow-ups due"],
      ],
      cta: "Open the pipeline",
      accent: "from-sky-500 to-sky-700",
    },
    {
      n: "3",
      href: "/transactions",
      title: "Transaction coordination",
      text: "Each deal under contract gets a document checklist, a deadline timeline (inspection, appraisal, financing, closing) and reminders scheduled from those dates.",
      stats: [
        [String(deadlinesWeek), "deadlines in 7 days"],
        [String(attention), "items overdue"],
      ],
      cta: "Open a deal",
      accent: "from-teal-500 to-teal-700",
    },
  ] as const;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-slate-900 px-5 py-6 text-white sm:px-8 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">Working prototype · sample brokerage · no login</p>
        <h1 className="mt-2 max-w-3xl text-2xl font-semibold leading-tight sm:text-3xl">
          The three MVP features of an AI real-estate platform, clickable end to end.
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">
          A lead comes in, gets scored and routed, lands in the pipeline with a drafted reply, moves through stages, and once it goes
          under contract a transaction file opens with its checklist, deadlines and reminders. Everything you change stays in your browser.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/leads" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100">
            Start with a lead
          </Link>
          <Link href="/pipeline" className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
            See the pipeline
          </Link>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        {features.map((f) => (
          <Card key={f.href} className="flex flex-col overflow-hidden">
            <div className={`h-1.5 bg-gradient-to-r ${f.accent}`} />
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-900 text-xs font-bold text-white">{f.n}</span>
                <h2 className="text-base font-semibold">{f.title}</h2>
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{f.text}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {f.stats.map(([v, l]) => (
                  <div key={l} className="rounded-lg bg-slate-50 px-3 py-2">
                    <div className="text-xl font-semibold">{v}</div>
                    <div className="text-[11px] text-slate-500">{l}</div>
                  </div>
                ))}
              </div>
              <Link href={f.href} className="mt-4 rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white hover:bg-slate-800" data-testid={`cta-${f.n}`}>
                {f.cta}
              </Link>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <h2 className="text-base font-semibold">How this maps to your MVP scope</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-2 pr-4 font-semibold">Your feature</th>
                <th className="py-2 pr-4 font-semibold">Working in this demo</th>
                <th className="py-2 font-semibold">What the production MVP adds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top text-slate-700">
              <tr>
                <td className="py-3 pr-4 font-medium">AI Lead Qualification</td>
                <td className="py-3 pr-4">Real model call with a rules-engine fallback; score, category, readiness, routing reason, first reply. Signals shown so agents can trust the score.</td>
                <td className="py-3">Inbound webhooks for web forms, email inbox and SMS; per-brokerage routing rules (round-robin, territories, capacity); scoring tuned on your closed-deal history.</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium">Intelligent CRM</td>
                <td className="py-3 pr-4">Six-stage pipeline, drag and drop, interaction timeline, stage-aware follow-up drafts, quiet-contact flags.</td>
                <td className="py-3">Database with users and brokerage teams, two-way email/SMS sync into the timeline, scheduled follow-up sequences, search and reporting.</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium">Transaction Coordination</td>
                <td className="py-3 pr-4">Document checklist per deal, deadline timeline from the contract date, reminder schedule with overdue escalation; opens automatically at Under contract.</td>
                <td className="py-3">Secure document upload and client portal, e-signature integration, configurable contract periods per state, a reminder scheduler that actually sends.</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium">Later: property matching, MLS</td>
                <td className="py-3 pr-4 text-slate-500">Not in this demo.</td>
                <td className="py-3">The contact already stores budget, area and timeline, which is the input a matching feature or an MLS feed needs.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Right now: {reminders} reminders queued for the next 7 days across {state.deals.length} deals. Emails, SMS and reminders are simulated here; nothing is sent.
        </p>
      </Card>
    </div>
  );
}
