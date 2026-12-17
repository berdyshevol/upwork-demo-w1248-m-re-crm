"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { sendReminderNow, setDocStatus, toggleMilestone } from "@/lib/deals";
import { agentById } from "@/lib/seed";
import { docProgress, isDocOverdue, milestoneStatus, relDay, upcomingReminders, type MilestoneStatus } from "@/lib/transactions";
import type { Deal, DocStatus } from "@/lib/types";
import { useDemo } from "./DemoProvider";
import { Card, EventDot, SampleTag, SimTag, cx, dateLabel, dayLabel } from "./ui";

const money = (n: number) => (n ? `$${n.toLocaleString("en-US")}` : "Price TBD");

const MS_STYLE: Record<MilestoneStatus, { dot: string; text: string; label: string }> = {
  done: { dot: "bg-emerald-500 border-emerald-500", text: "text-emerald-700", label: "Done" },
  overdue: { dot: "bg-rose-500 border-rose-500", text: "text-rose-700", label: "Overdue" },
  "due-soon": { dot: "bg-amber-400 border-amber-400", text: "text-amber-800", label: "Due soon" },
  upcoming: { dot: "bg-white border-slate-300", text: "text-slate-600", label: "Upcoming" },
};

const DOC_STYLE: Record<DocStatus, string> = {
  collected: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  requested: "bg-sky-50 text-sky-700 ring-sky-200",
  missing: "bg-slate-100 text-slate-600 ring-slate-200",
};

export function TransactionsView() {
  const { state } = useDemo();
  const params = useSearchParams();
  const router = useRouter();
  const deal = state.deals.find((d) => d.id === params.get("d")) ?? state.deals[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">Transaction coordination</h1>
          <p className="text-sm text-slate-600">Every deal under contract gets a document checklist, a deadline timeline and reminders scheduled from those dates.</p>
        </div>
        <SampleTag />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" role="tablist" aria-label="Deals">
        {state.deals.map((d) => {
          const p = docProgress(d);
          const next = d.milestones.find((m) => !m.done);
          const overdue = d.milestones.some((m) => milestoneStatus(m) === "overdue") || d.docs.some(isDocOverdue);
          return (
            <button
              key={d.id}
              role="tab"
              aria-selected={d.id === deal?.id}
              data-testid={`deal-tab-${d.id}`}
              onClick={() => router.replace(`/transactions?d=${d.id}`, { scroll: false })}
              className={cx("rounded-xl border bg-white p-3 text-left shadow-sm", d.id === deal?.id ? "border-teal-500 ring-2 ring-teal-100" : "border-slate-200 hover:border-slate-300")}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{d.address}</div>
                  <div className="text-xs text-slate-500">
                    {d.side} · {d.clientName} · {money(d.price)}
                  </div>
                </div>
                {overdue && <span className="shrink-0 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">Needs attention</span>}
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full bg-teal-500" style={{ width: `${p.pct}%` }} />
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                <span>
                  {p.collected}/{p.total} documents
                </span>
                {next && (
                  <span>
                    Next: {next.label} {relDay(next.day)}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {deal ? <DealDetail deal={deal} /> : <Card className="p-6 text-sm text-slate-500">No deals under contract yet.</Card>}
    </div>
  );
}

function DealDetail({ deal }: { deal: Deal }) {
  const { update } = useDemo();
  const p = docProgress(deal);
  const reminders = upcomingReminders(deal);
  const agent = agentById(deal.agentId);
  const firstDay = deal.milestones[0].day;
  const span = Math.max(1, deal.milestones[deal.milestones.length - 1].day - firstDay);

  return (
    <div className="space-y-4" data-testid="deal-detail">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold" data-testid="deal-address">
              {deal.address}
            </h2>
            <p className="text-xs text-slate-500">
              {deal.side} · {money(deal.price)} · Agent {agent.name} · {deal.lender} · {deal.titleCo}
            </p>
          </div>
          {deal.contactId && (
            <Link href={`/pipeline?c=${deal.contactId}`} className="text-sm font-medium text-indigo-700 underline underline-offset-2">
              Open client in CRM
            </Link>
          )}
        </div>

        <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Deadline timeline</h3>
        <div className="relative mx-14 mt-2 hidden h-32 md:block" data-testid="deadline-timeline">
          <div className="absolute left-2 right-2 top-[35px] h-0.5 bg-slate-200" />
          {firstDay <= 0 && 0 <= firstDay + span && (
            <div className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `calc(0.5rem + (100% - 1rem) * ${(0 - firstDay) / span})` }}>
              <span className="rounded bg-indigo-600 px-1 text-[10px] font-semibold text-white">Today</span>
              <div className="h-6 w-0.5 bg-indigo-500" />
            </div>
          )}
          {deal.milestones.map((m) => {
            const st = milestoneStatus(m);
            const s = MS_STYLE[st];
            return (
              <div key={m.key} className="absolute top-6 flex w-32 -translate-x-1/2 flex-col items-center text-center" style={{ left: `calc(0.5rem + (100% - 1rem) * ${(m.day - firstDay) / span})` }}>
                <button
                  onClick={() => update((s2) => toggleMilestone(s2, deal.id, m.key))}
                  title={m.done ? "Reopen" : "Mark complete"}
                  aria-label={`${m.label}: ${s.label}. Toggle complete`}
                  className={cx("h-6 w-6 rounded-full border-2", s.dot)}
                />
                <span className="mt-1 text-xs font-semibold text-slate-800">{m.label}</span>
                <span className="text-[11px] text-slate-500">{dateLabel(m.day)}</span>
                <span className={cx("text-[11px] font-medium", s.text)} data-testid={`ms-${m.key}`}>
                  {st === "done" ? "Done" : st === "overdue" ? `Overdue ${-m.day}d` : relDay(m.day)}
                </span>
              </div>
            );
          })}
        </div>
        <ol className="mt-3 space-y-2 md:hidden">
          {deal.milestones.map((m) => {
            const st = milestoneStatus(m);
            return (
              <li key={m.key} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <span className="flex items-center gap-2">
                  <span className={cx("h-3 w-3 rounded-full border-2", MS_STYLE[st].dot)} />
                  {m.label}
                </span>
                <span className={cx("text-xs font-medium", MS_STYLE[st].text)}>
                  {dateLabel(m.day)} · {st === "done" ? "Done" : st === "overdue" ? `Overdue ${-m.day}d` : relDay(m.day)}
                </span>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Card className="min-w-0">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 className="text-sm font-semibold">Document checklist</h3>
            <span className="text-xs text-slate-600" data-testid="doc-progress">
              {p.collected} of {p.total} collected · {p.total - p.collected} outstanding
            </span>
          </div>
          <ul className="divide-y divide-slate-100" data-testid="doc-list">
            {deal.docs.map((d) => {
              const overdue = isDocOverdue(d);
              return (
                <li key={d.id} className="flex items-center gap-3 px-4 py-2" data-testid={`doc-${d.id}`}>
                  <span className={cx("grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold", d.status === "collected" ? "bg-emerald-500 text-white" : "border border-slate-300 text-transparent")}>✓</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{d.name}</div>
                    <div className="text-[11px] text-slate-500">
                      From {d.party.toLowerCase()} · due {dateLabel(d.dueDay)}
                      {overdue && <span className="ml-1 font-semibold text-rose-600">· overdue {-d.dueDay}d</span>}
                    </div>
                  </div>
                  <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ring-1", DOC_STYLE[d.status])} data-testid={`doc-status-${d.id}`}>
                    {d.status}
                  </span>
                  {d.status !== "collected" ? (
                    <button onClick={() => update((s) => setDocStatus(s, deal.id, d.id, "collected"))} className="shrink-0 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium hover:bg-slate-50">
                      Mark collected
                    </button>
                  ) : (
                    <button onClick={() => update((s) => setDocStatus(s, deal.id, d.id, "missing"))} className="shrink-0 rounded-md px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-100">
                      Undo
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="min-w-0 space-y-4">
          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-semibold">Upcoming automated reminders</h3>
              <SimTag>Next 14 days</SimTag>
            </div>
            {reminders.length === 0 ? (
              <p className="px-4 py-4 text-sm text-slate-500">Nothing scheduled. All documents collected and deadlines met.</p>
            ) : (
              <ul className="max-h-[360px] divide-y divide-slate-100 overflow-y-auto" data-testid="reminders">
                {reminders.map((r) => (
                  <li key={r.id} className="flex items-start gap-3 px-4 py-2.5">
                    <span className={cx("mt-0.5 w-16 shrink-0 text-[11px] font-semibold", r.urgent ? "text-rose-600" : "text-slate-600")}>{dayLabel(r.day)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-800">{r.text}</p>
                      <p className="text-[11px] text-slate-500">
                        To {r.to} · {r.channel}
                      </p>
                    </div>
                    <button onClick={() => update((s) => sendReminderNow(s, deal.id, r))} className="shrink-0 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium hover:bg-slate-50">
                      Send now
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500">Simulated: in production a scheduler sends these via email/SMS and logs them below.</p>
          </Card>

          <Card>
            <div className="border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-semibold">Activity</h3>
            </div>
            <ol className="max-h-[260px] space-y-3 overflow-y-auto px-4 py-3" data-testid="deal-activity">
              {[...deal.activity].reverse().map((e) => (
                <li key={e.id} className="flex gap-3">
                  <EventDot kind={e.kind} />
                  <div>
                    <p className="text-sm">{e.text}</p>
                    <p className="text-[11px] text-slate-500">
                      {dayLabel(e.day)}, {e.time}
                    </p>
                  </div>
                </li>
              ))}
              {deal.activity.length === 0 && <li className="text-sm text-slate-500">No activity yet.</li>}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
