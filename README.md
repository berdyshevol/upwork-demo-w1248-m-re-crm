# Real estate CRM + AI: working prototype

Live: https://upwork-demo-w1248-m-re-crm.vercel.app

A no-login demo of the three MVP features of an AI real-estate platform, on SAMPLE data for a fictional brokerage
("Harborline Realty"). Every person, phone, email and address is synthetic.

## What it shows

1. **AI lead qualification** (`/leads`): a lead inbox plus a box to paste any email / web-form / SMS lead. Returns a
   score 0-100, category (buyer / seller / renter / investor), readiness (hot / warm / cold), a routed agent with a
   one-line reason, the signals behind the score, and a drafted first reply. "Send reply and add to pipeline" creates
   the contact.
2. **Intelligent CRM** (`/pipeline`): kanban New -> Contacted -> Showing -> Offer -> Under contract -> Closed, drag and
   drop or stage buttons, contact drawer with an interaction timeline, quiet-contact flags, and a follow-up re-drafted
   for the current stage. Reaching "Under contract" opens a transaction file.
3. **Transaction coordination** (`/transactions`): per-deal document checklist (collected / requested / missing),
   deadline timeline (contract, inspection, appraisal, financing, closing), and the reminder schedule derived from
   those dates, with overdue escalation.

## How the AI works

- The rules engine (`lib/qualify.ts`) answers instantly and is the fallback, so the button never dies.
- With no key, `/api/qualify` builds the prompt server-side and queues it on the author's shared model gateway
  (`DEMO_LLM_URL`, no credential in this repo). The browser polls `/api/qualify/<handle>`; the gateway job id rides in an
  HMAC-signed httpOnly cookie (`DEMO_HANDLE_SECRET`, a signing key only). The model's JSON is validated
  (`lib/ai.ts`); anything malformed keeps the rules result.
- Optional BYOK (AI settings): Anthropic or OpenAI key kept in localStorage, call goes browser -> provider.
- With `DEMO_LLM_URL` unset (a clone, or the test run) the shared path is off and the rules engine is used.

## Simulated

Emails, SMS and reminders are logged to timelines but never sent ("would send via your email / SMS provider").
Visitor changes live in this browser's localStorage only; "Reset demo" restores the sample data. Dates are offsets from
the visitor's today, so deadlines always look current.

## Run and test

```
npm install
npm run test:unit      # vitest: scoring, routing, model-output parsing, CRM and deal transitions
npm run test:e2e       # playwright against next build && next start (desktop 1440 + mobile)
```

Built by [Oleg Berdyshev](https://oleg-berdyshev.vercel.app).
