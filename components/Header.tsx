"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cx } from "./ui";
import { SettingsDialog } from "./SettingsDialog";

const NAV = [
  { href: "/", label: "Overview", short: "Overview" },
  { href: "/leads", label: "AI lead qualification", short: "Leads" },
  { href: "/pipeline", label: "CRM pipeline", short: "Pipeline" },
  { href: "/transactions", label: "Transactions", short: "Deals" },
];

export function Header() {
  const path = usePathname();
  const [settings, setSettings] = useState(false);
  return (
    <header className="z-30 sm:sticky sm:top-0 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="bg-amber-50 text-center text-[11px] font-medium text-amber-900">
        Working prototype on SAMPLE data, fictional brokerage. No login, nothing is sent.
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M3 11 12 4l9 7" />
              <path d="M5 10v10h14V10" />
              <path d="M10 20v-6h4v6" />
            </svg>
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold">Harborline Realty</span>
            <span className="hidden text-[11px] text-slate-500 sm:block">AI CRM workspace (sample brokerage)</span>
          </span>
        </Link>
        <nav className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto" aria-label="Main">
          {NAV.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium sm:px-3",
                  active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100",
                )}
              >
                <span className="sm:hidden">{n.short}</span>
                <span className="hidden sm:inline">{n.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button onClick={() => setSettings(true)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
            AI settings
          </button>
          <button
            onClick={() => {
              localStorage.removeItem("hr-demo-state");
              window.location.reload();
            }}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset demo
          </button>
        </div>
      </div>
      <SettingsDialog open={settings} onClose={() => setSettings(false)} />
    </header>
  );
}
