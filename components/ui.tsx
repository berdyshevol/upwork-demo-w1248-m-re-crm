import type { ReactNode } from "react";
import { agentById } from "@/lib/seed";
import type { Category, EventKind, Readiness } from "@/lib/types";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

const READY_STYLE: Record<Readiness, string> = {
  hot: "bg-rose-50 text-rose-700 ring-rose-200",
  warm: "bg-amber-50 text-amber-800 ring-amber-200",
  cold: "bg-sky-50 text-sky-700 ring-sky-200",
};

export function ReadinessBadge({ r }: { r: Readiness }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1", READY_STYLE[r])}>
      <span className={cx("h-1.5 w-1.5 rounded-full", r === "hot" ? "bg-rose-500" : r === "warm" ? "bg-amber-500" : "bg-sky-500")} />
      {r}
    </span>
  );
}

const CAT_STYLE: Record<Category, string> = {
  buyer: "bg-indigo-50 text-indigo-700",
  seller: "bg-emerald-50 text-emerald-700",
  renter: "bg-violet-50 text-violet-700",
  investor: "bg-teal-50 text-teal-800",
};

export function CategoryBadge({ c }: { c: Category }) {
  return <span className={cx("rounded-md px-1.5 py-0.5 text-[11px] font-medium capitalize", CAT_STYLE[c])}>{c}</span>;
}

export function ScoreRing({ score, size = 40 }: { score: number; size?: number }) {
  const r = size / 2 - 4;
  const circ = 2 * Math.PI * r;
  const color = score >= 70 ? "#e11d48" : score >= 45 ? "#d97706" : "#0284c7";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`Score ${score}`} role="img">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth="4" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={`${(score / 100) * circ} ${circ}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fontSize={size * 0.32} fontWeight="700" fill="#0f172a">
        {score}
      </text>
    </svg>
  );
}

export function AgentChip({ id, compact }: { id: string; compact?: boolean }) {
  const a = agentById(id);
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
      <span className="grid h-5 w-5 place-items-center rounded-full bg-slate-800 text-[9px] font-semibold text-white">{a.initials}</span>
      {!compact && a.name}
    </span>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("rounded-xl border border-slate-200 bg-white shadow-sm", className)}>{children}</section>;
}

export function SampleTag() {
  return <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">Sample data</span>;
}

export function SimTag({ children = "Simulated" }: { children?: ReactNode }) {
  return <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">{children}</span>;
}

const EVENT_ICON: Record<EventKind, string> = {
  lead: "IN",
  ai: "AI",
  email: "EM",
  sms: "TX",
  call: "CL",
  showing: "SH",
  stage: "ST",
  note: "NT",
  doc: "DC",
  reminder: "RM",
};
const EVENT_STYLE: Record<EventKind, string> = {
  lead: "bg-slate-800 text-white",
  ai: "bg-indigo-600 text-white",
  email: "bg-sky-100 text-sky-800",
  sms: "bg-sky-100 text-sky-800",
  call: "bg-emerald-100 text-emerald-800",
  showing: "bg-amber-100 text-amber-800",
  stage: "bg-violet-100 text-violet-800",
  note: "bg-slate-100 text-slate-700",
  doc: "bg-teal-100 text-teal-800",
  reminder: "bg-rose-100 text-rose-800",
};

export function EventDot({ kind }: { kind: EventKind }) {
  return <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full text-[9px] font-bold", EVENT_STYLE[kind])}>{EVENT_ICON[kind]}</span>;
}

export function dayLabel(day: number): string {
  if (day === 0) return "Today";
  if (day === -1) return "Yesterday";
  if (day === 1) return "Tomorrow";
  return day < 0 ? `${-day}d ago` : `In ${day}d`;
}

/** Calendar date for a day offset, from the visitor's real today. */
export function dateLabel(day: number): string {
  const d = new Date();
  d.setDate(d.getDate() + day);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
