"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { addNote, known, daysSinceTouch, draftFollowUp, followUpDue, logFollowUp, moveContact } from "@/lib/crm";
import { AGENTS, agentById } from "@/lib/seed";
import { STAGES, type Contact, type Stage } from "@/lib/types";
import { useDemo } from "./DemoProvider";
import { AgentChip, Card, CategoryBadge, EventDot, ReadinessBadge, SampleTag, ScoreRing, SimTag, cx, dayLabel } from "./ui";

const STAGE_ACCENT: Record<Stage, string> = {
  New: "bg-indigo-500",
  Contacted: "bg-sky-500",
  Showing: "bg-amber-500",
  Offer: "bg-violet-500",
  "Under contract": "bg-teal-500",
  Closed: "bg-emerald-500",
};

export function PipelineView() {
  const { state, update } = useDemo();
  const params = useSearchParams();
  const router = useRouter();
  const openId = params.get("c");
  const open = state.contacts.find((c) => c.id === openId) ?? null;
  const [agent, setAgent] = useState("all");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<Stage | null>(null);

  const setOpen = (id: string | null) => router.replace(id ? `/pipeline?c=${id}` : "/pipeline", { scroll: false });
  const visible = state.contacts.filter((c) => agent === "all" || c.agentId === agent);
  const active = state.contacts.filter((c) => c.stage !== "Closed");
  const due = active.filter(followUpDue).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">CRM pipeline</h1>
          <p className="text-sm text-slate-600">Drag a card to another stage, or open a contact to move it, see its timeline and send the drafted follow-up.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Stat label="Active" value={active.length} />
          <Stat label="Hot" value={active.filter((c) => c.readiness === "hot").length} tone="rose" />
          <Stat label="Follow-ups due" value={due} tone="amber" testid="followups-due" />
          <select aria-label="Filter by agent" value={agent} onChange={(e) => setAgent(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs">
            <option value="all">All agents</option>
            {AGENTS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <SampleTag />
        </div>
      </div>

      <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        <div className="grid min-w-[1100px] grid-cols-6 gap-3">
          {STAGES.map((stage) => {
            const cards = visible.filter((c) => c.stage === stage);
            return (
              <div
                key={stage}
                data-testid={`column-${stage}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOverStage(stage);
                }}
                onDragLeave={() => setOverStage((s) => (s === stage ? null : s))}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData("text/plain") || dragId;
                  if (id) update((s) => moveContact(s, id, stage));
                  setDragId(null);
                  setOverStage(null);
                }}
                className={cx("flex min-h-[420px] flex-col rounded-xl border bg-slate-100/70 p-2", overStage === stage ? "border-indigo-400 bg-indigo-50" : "border-slate-200")}
              >
                <div className="flex items-center justify-between px-1.5 pb-2 pt-1">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <span className={cx("h-2 w-2 rounded-full", STAGE_ACCENT[stage])} />
                    {stage}
                  </span>
                  <span className="rounded-full bg-white px-1.5 text-[11px] font-medium text-slate-500">{cards.length}</span>
                </div>
                <div className="flex flex-col gap-2">
                  {cards.map((c) => (
                    <ContactCard key={c.id} c={c} selected={c.id === openId} onOpen={() => setOpen(c.id)} onDrag={() => setDragId(c.id)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {open && <ContactDrawer key={open.id} c={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Stat({ label, value, tone, testid }: { label: string; value: number; tone?: "rose" | "amber"; testid?: string }) {
  return (
    <span className={cx("rounded-lg border px-2.5 py-1.5", tone === "rose" ? "border-rose-200 bg-rose-50 text-rose-800" : tone === "amber" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-slate-200 bg-white")}>
      {label} <b data-testid={testid}>{value}</b>
    </span>
  );
}

function ContactCard({ c, selected, onOpen, onDrag }: { c: Contact; selected: boolean; onOpen: () => void; onDrag: () => void }) {
  const dueFlag = followUpDue(c);
  return (
    <button
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", c.id);
        onDrag();
      }}
      onClick={onOpen}
      data-testid={`card-${c.id}`}
      className={cx(
        "rounded-lg border bg-white p-2.5 text-left shadow-sm transition hover:border-slate-300 hover:shadow",
        selected ? "border-indigo-400 ring-2 ring-indigo-200" : "border-slate-200",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{c.name}</div>
          <div className="mt-0.5 truncate text-[11px] text-slate-500">
            {[c.area, c.budget].filter(known).join(" · ") || `via ${c.source}`}
          </div>
        </div>
        <ScoreRing score={c.score} size={32} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <CategoryBadge c={c.category} />
        <ReadinessBadge r={c.readiness} />
      </div>
      <div className="mt-2 flex items-center justify-between">
        <AgentChip id={c.agentId} compact />
        {dueFlag ? (
          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900" data-testid="due-flag">
            Follow-up due · {daysSinceTouch(c)}d quiet
          </span>
        ) : (
          <span className="text-[10px] text-slate-400">Touched {dayLabel(c.lastTouchDay).toLowerCase()}</span>
        )}
      </div>
    </button>
  );
}

function ContactDrawer({ c, onClose }: { c: Contact; onClose: () => void }) {
  const { state, update } = useDemo();
  const draft = draftFollowUp(c);
  const [body, setBody] = useState(draft.body);
  const [note, setNote] = useState("");
  const deal = state.deals.find((d) => d.contactId === c.id);
  const a = agentById(c.agentId);

  // the stage (and so the draft) changes while the drawer is open
  useEffect(() => setBody(draft.body), [draft.body]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const events = [...c.events].reverse();

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/20" onClick={onClose}>
      <aside
        role="dialog"
        aria-label={`Contact ${c.name}`}
        data-testid="contact-drawer"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[520px] flex-col overflow-y-auto bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            <ScoreRing score={c.score} size={48} />
            <div>
              <h2 className="text-base font-semibold">{c.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <CategoryBadge c={c.category} />
                <ReadinessBadge r={c.readiness} />
                <span className="text-xs text-slate-500">via {c.source}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100">
            ✕
          </button>
        </div>

        <div className="space-y-5 px-5 py-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Stage</h3>
            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6" role="group" aria-label="Move to stage">
              {STAGES.map((s) => (
                <button
                  key={s}
                  onClick={() => update((st) => moveContact(st, c.id, s))}
                  aria-pressed={c.stage === s}
                  className={cx(
                    "rounded-md border px-1.5 py-1.5 text-[11px] font-medium leading-tight",
                    c.stage === s ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-600 hover:bg-slate-50",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
            {deal && (
              <Link href={`/transactions?d=${deal.id}`} className="mt-2 inline-block text-sm font-medium text-teal-700 underline underline-offset-2" data-testid="deal-link">
                Open transaction file
              </Link>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {(
              [
                ["Agent", a.name],
                ["Budget", c.budget],
                ["Area", c.area],
                ["Timeline", c.timeline],
                ["Financing", c.financing],
                ["Phone", c.phone || "Not stated"],
                ["Email", c.email || "Not stated"],
                ["Last touch", dayLabel(c.lastTouchDay)],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-[11px] text-slate-500">{k}</dt>
                <dd className="truncate font-medium">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3" data-testid="followup">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Auto-drafted follow-up</h3>
              <div className="flex items-center gap-1.5">
                {followUpDue(c) && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">Due: {daysSinceTouch(c)}d quiet</span>}
                <SimTag>{draft.channel}</SimTag>
              </div>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              Subject: <span className="font-medium text-slate-800" data-testid="followup-subject">{draft.subject}</span> · drafted for stage <b>{c.stage}</b>
            </p>
            <textarea aria-label="Follow-up draft" data-testid="followup-body" value={body} onChange={(e) => setBody(e.target.value)} rows={6} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed" />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">Would send via your email / SMS provider. Simulated here.</span>
              <button onClick={() => update((s) => logFollowUp(s, c.id, draft.channel, draft.subject))} className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700">
                Send follow-up
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Interaction timeline</h3>
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                update((s) => addNote(s, c.id, note));
                setNote("");
              }}
            >
              <input aria-label="Add a note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Log a call or note..." className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
              <button disabled={!note.trim()} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium disabled:opacity-40">
                Log
              </button>
            </form>
            <ol className="mt-3 space-y-3" data-testid="timeline">
              {events.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <EventDot kind={e.kind} />
                  <div className="min-w-0">
                    <p className="text-sm text-slate-800">{e.text}</p>
                    <p className="text-[11px] text-slate-500">
                      {dayLabel(e.day)}, {e.time}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </aside>
    </div>
  );
}

export function PipelineCardSkeleton() {
  return <Card className="p-6 text-sm text-slate-500">Loading pipeline...</Card>;
}
