"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { parseModelOutput, buildPrompt } from "@/lib/ai";
import { callByok, readByok, MODELS } from "@/lib/byok";
import { activeLoad, addLeadToPipeline, logFollowUp } from "@/lib/crm";
import { qualifyRules, capitalize } from "@/lib/qualify";
import { agentById } from "@/lib/seed";
import type { LeadSource, Qualification, QualificationSource } from "@/lib/types";
import { useDemo } from "./DemoProvider";
import { AgentChip, Card, CategoryBadge, ReadinessBadge, SampleTag, ScoreRing, SimTag, cx, dayLabel } from "./ui";

const SOURCES: LeadSource[] = ["Web form", "Email", "SMS", "Listing portal"];
const POLL_MS = 2000;
const POLL_LIMIT_MS = 120_000;

type AiStatus =
  | { kind: "idle" }
  | { kind: "working"; via: string; startedAt: number }
  | { kind: "done"; via: string; prevScore: number }
  | { kind: "fallback"; message: string };

export function LeadsView() {
  const { state, update } = useDemo();
  const [leadId, setLeadId] = useState<string | undefined>(state.inbox.find((l) => !l.contactId)?.id);
  const selected = state.inbox.find((l) => l.id === leadId);
  const [message, setMessage] = useState(selected?.message ?? "");
  const [source, setSource] = useState<LeadSource>(selected?.source ?? "Web form");
  const [from, setFrom] = useState(selected?.from ?? "");
  const [result, setResult] = useState<Qualification | null>(null);
  const [qSource, setQSource] = useState<QualificationSource>("rules");
  const [ai, setAi] = useState<AiStatus>({ kind: "idle" });
  const [reply, setReply] = useState("");
  const [addedId, setAddedId] = useState<string | undefined>(selected?.contactId);
  const [copied, setCopied] = useState(false);
  const run = useRef(0);
  const [, tick] = useState(0);

  useEffect(() => {
    if (ai.kind !== "working") return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [ai.kind]);

  useEffect(() => () => void (run.current += 1), []);

  function pick(id: string) {
    const l = state.inbox.find((x) => x.id === id);
    if (!l) return;
    run.current += 1;
    setLeadId(id);
    setMessage(l.message);
    setSource(l.source);
    setFrom(l.from);
    setResult(null);
    setAi({ kind: "idle" });
    setAddedId(l.contactId);
  }

  async function qualify() {
    const text = message.trim();
    if (!text) return;
    const myRun = ++run.current;
    const load = activeLoad(state);
    const base = qualifyRules(text, load);
    setResult(base);
    setReply(base.reply);
    setQSource("rules");
    setAddedId(selected?.message === message ? selected?.contactId : undefined);
    setCopied(false);

    const byok = readByok();
    const live = () => run.current === myRun;
    const accept = (raw: string, via: QualificationSource, label: string) => {
      if (!live()) return;
      const q = parseModelOutput(raw, base);
      if (!q) return setAi({ kind: "fallback", message: "The model's answer could not be read, so the rules-engine result is kept." });
      setResult(q);
      setReply(q.reply);
      setQSource(via);
      setAi({ kind: "done", via: label, prevScore: base.score });
    };

    const acceptStructured = (q: Qualification, parsed: boolean, label: string) => {
      if (!live()) return;
      if (!parsed) return setAi({ kind: "fallback", message: "The model's answer could not be read, so the rules-engine result is kept." });
      setResult(q);
      setReply(q.reply);
      setQSource("shared-ai");
      setAi({ kind: "done", via: label, prevScore: base.score });
    };

    if (byok) {
      const label = `${MODELS[byok.provider].label} ${byok.model}, your key`;
      setAi({ kind: "working", via: label, startedAt: Date.now() });
      try {
        accept(await callByok(byok, buildPrompt(text, load)), "byok", label);
      } catch (e) {
        if (live()) setAi({ kind: "fallback", message: `${(e as Error).message}. Showing the rules-engine result.` });
      }
      return;
    }

    const label = "author's shared model";
    setAi({ kind: "working", via: label, startedAt: Date.now() });
    try {
      const res = await fetch("/api/qualify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: text, load }) });
      const body = (await res.json().catch(() => ({}))) as { id?: string; error?: string; reason?: string };
      if (!res.ok || !body.id) {
        if (!live()) return;
        const msg =
          body.reason === "off"
            ? "Shared AI is off on this deploy, showing the rules-engine result. Add your own key in AI settings to use a model."
            : body.reason === "rate_limited"
              ? "Shared AI is busy right now, showing the rules-engine result. Try again in a minute or add your own key."
              : `${body.error ?? "Shared AI unavailable"}. Showing the rules-engine result.`;
        return setAi({ kind: "fallback", message: msg });
      }
      const started = Date.now();
      while (live() && Date.now() - started < POLL_LIMIT_MS) {
        await new Promise((r) => setTimeout(r, POLL_MS));
        if (!live()) return;
        const p = await fetch(`/api/qualify/${body.id}`, {
          method: "POST",
          cache: "no-store",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ message: text, load }),
        });
        const j = (await p.json().catch(() => ({ status: "error", message: "Bad response" }))) as {
          status: string;
          qualification?: Qualification;
          parsed?: boolean;
          message?: string;
        };
        if (j.status === "running") continue;
        if (j.status === "done" && j.qualification) return acceptStructured(j.qualification, j.parsed === true, label);
        return live() && setAi({ kind: "fallback", message: `${j.message ?? "Shared AI failed"}. Showing the rules-engine result.` });
      }
      if (live()) setAi({ kind: "fallback", message: "Shared AI took too long, showing the rules-engine result." });
    } catch {
      if (live()) setAi({ kind: "fallback", message: "Shared AI is unreachable, showing the rules-engine result." });
    }
  }

  function addToPipeline(sendReply: boolean) {
    if (!result) return;
    const out = addLeadToPipeline(state, {
      leadId: selected && selected.message === message ? selected.id : undefined,
      message,
      source,
      from,
      q: { ...result, reply },
      qSource,
    });
    const next = sendReply ? logFollowUp(out.state, out.contactId, source === "SMS" ? "SMS" : "Email", "First reply to new lead") : out.state;
    update(() => next);
    setAddedId(out.contactId);
  }

  const pending = state.inbox.filter((l) => !l.contactId).length;
  const agent = result ? agentById(result.agentId) : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
      <Card className="h-fit">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">Lead inbox</h2>
            <p className="text-xs text-slate-500">{pending} waiting for qualification</p>
          </div>
          <SampleTag />
        </div>
        <ul className="divide-y divide-slate-100" aria-label="Lead inbox">
          {state.inbox.map((l) => (
            <li key={l.id}>
              <button
                onClick={() => pick(l.id)}
                data-testid={`inbox-${l.id}`}
                className={cx("w-full px-4 py-3 text-left hover:bg-slate-50", l.id === leadId && "bg-indigo-50/60 ring-1 ring-inset ring-indigo-200")}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">{l.from}</span>
                  <span className="shrink-0 text-[11px] text-slate-500">
                    {dayLabel(l.receivedDay)} {l.receivedTime}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">{l.source}</span>
                  {l.contactId ? <span className="text-[11px] font-medium text-emerald-700">In pipeline</span> : <span className="text-[11px] font-medium text-indigo-700">New</span>}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">{l.message}</p>
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          In production these arrive by webhook from your web forms, a shared inbox and an SMS number. Here you can also paste any message on the right.
        </div>
      </Card>

      <div className="order-first space-y-5 lg:order-none">
        <Card className="p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="text-lg font-semibold">AI lead qualification</h1>
              <p className="text-sm text-slate-600">Paste an incoming email, web-form or SMS lead. You get a score, category, readiness, a routed agent and a first reply.</p>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[160px_1fr]">
            <label className="text-sm">
              <span className="text-xs font-medium text-slate-600">Channel</span>
              <select aria-label="Channel" value={source} onChange={(e) => setSource(e.target.value as LeadSource)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm">
                {SOURCES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-xs font-medium text-slate-600">From (optional)</span>
              <input aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Name or phone" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
          </div>
          <label className="mt-3 block text-sm">
            <span className="text-xs font-medium text-slate-600">Lead message</span>
            <textarea
              aria-label="Lead message"
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (selected && e.target.value !== selected.message) setLeadId(undefined);
              }}
              rows={4}
              maxLength={2000}
              placeholder='e.g. "Hi, we are pre-approved for $400k and want a 3 bed in Oak Park before school starts..."'
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm leading-relaxed"
            />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              onClick={qualify}
              disabled={!message.trim() || ai.kind === "working"}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {ai.kind === "working" ? "AI is reviewing..." : "Qualify lead"}
            </button>
            <span className="text-xs text-slate-500">Rules engine answers instantly; the AI result replaces it when it arrives.</span>
          </div>
        </Card>

        {result && agent && (
          <Card className="overflow-hidden" >
            <div data-testid="qualification" className="contents">
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs" data-testid="ai-status">
                <span className="font-medium text-slate-700">Result source:</span>
                <span data-testid="result-source" className={cx("rounded px-1.5 py-0.5 font-semibold", qSource === "rules" ? "bg-slate-200 text-slate-700" : "bg-indigo-600 text-white")}>
                  {qSource === "rules" ? "Rules engine (deterministic)" : qSource === "byok" ? "AI model, your key" : "AI model, shared"}
                </span>
                {ai.kind === "working" && (
                  <span className="flex items-center gap-1.5 text-indigo-700">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
                    AI refining on the {ai.via}... {Math.round((Date.now() - ai.startedAt) / 1000)}s
                  </span>
                )}
                {ai.kind === "done" && (
                  <span className="text-slate-600">
                    via {ai.via}. Rules engine said {ai.prevScore}, AI says {result.score}.
                  </span>
                )}
                {ai.kind === "fallback" && <span className="text-amber-800" data-testid="fallback-note">{ai.message}</span>}
              </div>

              <div className="grid gap-5 p-4 sm:p-5 xl:grid-cols-[1fr_1.1fr]">
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <ScoreRing score={result.score} size={76} />
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span data-testid="lead-score" className="sr-only">
                          {result.score}
                        </span>
                        <span data-testid="lead-category">
                          <CategoryBadge c={result.category} />
                        </span>
                        <span data-testid="lead-readiness">
                          <ReadinessBadge r={result.readiness} />
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{result.summary}</p>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Why this score</h3>
                    <ul className="mt-1.5 space-y-1 text-sm text-slate-700">
                      {result.signals.map((s) => (
                        <li key={s} className="flex gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3" data-testid="routing">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Routed to</h3>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-xs font-semibold text-white">{agent.initials}</span>
                      <div>
                        <div className="text-sm font-semibold" data-testid="routed-agent">
                          {agent.name}
                        </div>
                        <div className="text-xs text-slate-600">{agent.blurb}</div>
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-slate-700" data-testid="routing-reason">
                      {capitalize(result.routingReason)}
                    </p>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                    {(
                      [
                        ["Name", result.facts.name],
                        ["Budget", result.facts.budget],
                        ["Area", result.facts.area],
                        ["Timeline", result.facts.timeline],
                        ["Financing", result.facts.financing],
                        ["Contact", result.facts.phone ?? result.facts.email],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-[11px] text-slate-500">{k}</dt>
                        <dd className="truncate font-medium text-slate-800">{v || <span className="font-normal text-slate-400">Not stated</span>}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="flex flex-col">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Suggested first reply</h3>
                    <SimTag>Draft</SimTag>
                  </div>
                  <textarea aria-label="Suggested reply" data-testid="suggested-reply" value={reply} onChange={(e) => setReply(e.target.value)} rows={9} className="mt-1.5 w-full flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm leading-relaxed" />
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {addedId ? (
                      <>
                        <span className="text-sm font-medium text-emerald-700" data-testid="added-note">
                          Added to pipeline as New, assigned to <AgentChip id={result.agentId} />
                        </span>
                        <Link href={`/pipeline?c=${addedId}`} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white">
                          Open contact in pipeline
                        </Link>
                      </>
                    ) : (
                      <>
                        <button onClick={() => addToPipeline(true)} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800">
                          Send reply and add to pipeline
                        </button>
                        <button onClick={() => addToPipeline(false)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50">
                          Add without replying
                        </button>
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(reply).catch(() => {});
                            setCopied(true);
                          }}
                          className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
                        >
                          {copied ? "Copied" : "Copy"}
                        </button>
                      </>
                    )}
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Sending is simulated: in production it would go out via your email provider or SMS number and be logged to the contact timeline.
                  </p>
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
