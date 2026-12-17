"use client";

import { useEffect, useState } from "react";
import { clearByok, MODELS, readByok, saveByok, type Provider } from "@/lib/byok";

type Props = { open: boolean; onClose: () => void };

export function SettingsDialog(props: Props) {
  return props.open ? <SettingsForm {...props} /> : null;
}

function SettingsForm({ onClose }: Props) {
  const saved = readByok();
  const [provider, setProvider] = useState<Provider>(saved?.provider ?? "anthropic");
  const [model, setModel] = useState(saved?.model ?? MODELS.anthropic.models[0]);
  const [apiKey, setApiKey] = useState(saved?.apiKey ?? "");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="ai-settings-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 id="ai-settings-title" className="text-base font-semibold">AI settings (optional)</h2>
        <p className="mt-1 text-sm text-slate-600">
          Without a key, lead qualification runs on the author&apos;s shared model: it queues, so it can take 20-60 seconds. You see
          the instant rules-engine result right away and the AI result replaces it when it arrives.
        </p>
        <p className="mt-2 text-sm text-slate-600">
          With your own key, the call goes straight from your browser to the provider and answers in seconds. The key stays in
          this browser (localStorage) and never reaches this site&apos;s server.
        </p>
        <div className="mt-4 space-y-3 text-sm">
          <label className="block">
            <span className="font-medium text-slate-700">Provider</span>
            <select
              value={provider}
              onChange={(e) => {
                const p = e.target.value as Provider;
                setProvider(p);
                setModel(MODELS[p].models[0]);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              {(Object.keys(MODELS) as Provider[]).map((p) => (
                <option key={p} value={p}>
                  {MODELS[p].label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">Model</span>
            <select value={model} onChange={(e) => setModel(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
              {MODELS[provider].models.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">{MODELS[provider].label} API key</span>
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Paste your key" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
        </div>
        <div className="mt-5 flex justify-between gap-2">
          <button
            onClick={() => {
              clearByok();
              onClose();
            }}
            className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            Remove key
          </button>
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
              Cancel
            </button>
            <button
              disabled={!apiKey.trim()}
              onClick={() => {
                saveByok({ provider, model, apiKey: apiKey.trim() });
                onClose();
              }}
              className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
            >
              Save key
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
