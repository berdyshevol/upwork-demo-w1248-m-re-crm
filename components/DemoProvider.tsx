"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { seedState, STATE_VERSION } from "@/lib/seed";
import type { DemoState } from "@/lib/types";

/**
 * Visitor state lives in this browser only (localStorage), never on the
 * server (ADR 0001). Reset restores the sample data.
 */
const KEY = "hr-demo-state";

type Ctx = { state: DemoState; update: (fn: (s: DemoState) => DemoState) => void; reset: () => void };
const DemoCtx = createContext<Ctx | null>(null);

function load(): DemoState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as DemoState;
      if (s && s.version === STATE_VERSION && Array.isArray(s.contacts)) return s;
    }
  } catch {
    /* corrupted: fall back to seed */
  }
  return seedState();
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState | null>(null);

  useEffect(() => {
    // localStorage exists only in the browser, so the first read happens after mount
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(load());
  }, []);

  const update = useCallback((fn: (s: DemoState) => DemoState) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage full or blocked: keep in memory for this visit */
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    localStorage.removeItem(KEY);
    setState(seedState());
  }, []);

  if (!state) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-16 text-center text-sm text-slate-500" aria-busy="true">
        Loading sample data...
      </div>
    );
  }
  return <DemoCtx.Provider value={{ state, update, reset }}>{children}</DemoCtx.Provider>;
}

export function useDemo(): Ctx {
  const ctx = useContext(DemoCtx);
  if (!ctx) throw new Error("useDemo outside DemoProvider");
  return ctx;
}
