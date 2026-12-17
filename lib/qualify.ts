import { AGENTS, AREAS, agentById } from "./seed";
import type { Agent, Category, Qualification, Readiness } from "./types";

/**
 * Rules-engine lead qualification. It is the instant first pass and the
 * fallback whenever the model is unavailable, so it must always return a
 * complete, sensible Qualification for any text, including empty or junk.
 */

const has = (t: string, words: (string | RegExp)[]) =>
  words.some((w) => (typeof w === "string" ? t.includes(w) : w.test(t)));

export function detectCategory(text: string): Category {
  const t = text.toLowerCase();
  if (has(t, ["cap rate", "investor", "investment", "multifamily", "multi-family", "duplex", "fourplex", "triplex", "rental income", "cash flow", "flip", "1031", "off market", "off-market", "portfolio"]))
    return "investor";
  if (has(t, ["sell my", "selling", "sell our", "list my", "list our", "listing my", "what's it worth", "what is it worth", "worth?", "home value", "valuation", "cma", /\bsell\b/]))
    return "seller";
  if (has(t, [/\brent\b/, "renting", "/mo", "per month", "a month", "lease", "apartment", "tenant"]) && !has(t, ["lease ends", "lease is up", "rent-to-own"]))
    return "renter";
  return "buyer";
}

export function extractBudget(text: string): string | undefined {
  const m = text.match(/\$\s?(\d[\d,.]*)\s?(k|m|million)?(\s?\/\s?mo| per month| a month)?/i) ?? text.match(/\b(\d{3,4}|\d(?:\.\d+)?)\s?(k|m)\b/i);
  if (!m) return undefined;
  let s = m[0].trim();
  if (!s.startsWith("$")) s = `$${s}`;
  return s.replace(/\s+/g, "");
}

export function extractArea(text: string): string | undefined {
  const t = text.toLowerCase();
  return AREAS.find((a) => t.includes(a.toLowerCase()));
}

export function extractName(text: string): string | undefined {
  const m = text.match(/\b(?:[Ii]'?m|[Ii] am|[Mm]y name is|[Tt]his is)\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/);
  return m?.[1];
}

type Timing = { label: string; points: number; signal: string };

export function detectTiming(text: string): Timing | undefined {
  const t = text.toLowerCase();
  if (has(t, ["asap", "this weekend", "this week", "tomorrow", "today", "right away", "move fast", "urgent", "by the 1st", "lease ends", "next week", "relocat"]))
    return { label: "Immediate (days to weeks)", points: 25, signal: "Urgent timeline" };
  if (has(t, ["next month", "30 days", "within a month", "60 days", "this month"]))
    return { label: "Within 30-60 days", points: 22, signal: "Near-term timeline" };
  if (has(t, ["spring", "summer", "fall", "winter", "few months", "3 months", "6 months", "this year", "sometime"]))
    return { label: "2-6 months", points: 12, signal: "Months-out timeline" };
  if (has(t, ["next year", "someday", "eventually", "just browsing", "just looking", "curious", "not sure", "no rush"]))
    return { label: "6+ months / browsing", points: -10, signal: "Early-stage, browsing" };
  return undefined;
}

export function detectFinancing(text: string, category: Category): { label: string; points: number } | undefined {
  const t = text.toLowerCase();
  if (has(t, ["cash buyer", "all cash", "paying cash", "in cash", "cash offer", /(?<!on[\s-])\bcash\b(?![\s-]*(flow|on[\s-]cash))/])) return { label: "Cash", points: 22 };
  if (has(t, ["pre-approved", "preapproved", "pre approved", "pre-qualified", "prequalified"])) return { label: "Pre-approved", points: 20 };
  if (category === "seller" && has(t, ["renovated", "updated", "bed", "bath"])) return { label: "Property details shared", points: 8 };
  if (category === "renter" && has(t, ["income", "references", "credit"])) return { label: "Rental application ready", points: 10 };
  return undefined;
}

export function extractContact(text: string): { phone?: string; email?: string } {
  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0];
  const phone = text.match(/(\+?1[\s-]?)?\(?\d{3}\)?[\s-]?\d{3}[\s-]\d{4}|\b555-\d{4}\b/)?.[0];
  return { phone, email };
}

export function readinessFor(score: number): Readiness {
  if (score >= 70) return "hot";
  if (score >= 45) return "warm";
  return "cold";
}

/** Route by category specialty first, then area coverage, then lightest active load. */
export function routeLead(
  category: Category,
  area: string | undefined,
  load: Record<string, number> = {},
): { agent: Agent; reason: string } {
  const specialists = AGENTS.filter((a) => a.focus[0] === category);
  const secondary = AGENTS.filter((a) => a.focus.includes(category) && a.focus[0] !== category);
  let pool = specialists.length ? specialists : secondary.length ? secondary : AGENTS;
  if (area) {
    const local = [...specialists, ...secondary].filter((a) => a.areas.includes(area));
    if (local.length) pool = local;
  }
  const agent = [...pool].sort((a, b) => (load[a.id] ?? 0) - (load[b.id] ?? 0) || a.name.localeCompare(b.name))[0];
  const parts = [`${capitalize(category)} specialist`];
  if (area && agent.areas.includes(area)) parts.push(`covers ${area}`);
  const n = load[agent.id];
  if (n !== undefined) parts.push(`${n} active ${n === 1 ? "lead" : "leads"}`);
  return { agent, reason: parts.join(", ") };
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function draftReply(q: Pick<Qualification, "category" | "readiness" | "facts">, agent: Agent): string {
  const first = q.facts.name?.split(" ")[0];
  const hi = first ? `Hi ${first},` : "Hi there,";
  const sig = `\n\n${agent.name}\nHarborline Realty`;
  const area = q.facts.area ? ` in ${q.facts.area}` : "";
  const budget = q.facts.budget ? ` around ${q.facts.budget}` : "";
  switch (q.category) {
    case "buyer":
      return q.readiness === "hot"
        ? `${hi} thanks for reaching out. I can line up showings${area}${budget} as soon as this week. Do Saturday 10am or Sunday 1pm work for a first tour? I'll send a short list of matches today.${sig}`
        : q.readiness === "warm"
          ? `${hi} thanks for getting in touch. I'll set up a saved search${area}${budget} so you see new listings first. Would a 15-minute call this week help pin down must-haves and timing?${sig}`
          : `${hi} happy to help whenever you're ready. I'll send a monthly market snapshot${area} so you can watch prices without any pressure. Just reply when you'd like to start looking.${sig}`;
    case "seller":
      return `${hi} thanks for thinking of us. I'll prepare a free comparative market analysis for your home${area} with recent sales nearby. Could I stop by for 20 minutes this week to see the updates in person?${sig}`;
    case "renter":
      return `${hi} thanks for your message. I'll confirm availability today and send similar rentals${area}${budget}. If you have proof of income ready, we can book a viewing as early as tomorrow.${sig}`;
    case "investor":
      return `${hi} thanks for reaching out. I track on- and off-market multifamily${area} and can send deals that meet your return target with rent rolls attached. What's your ideal unit count and close timeline?${sig}`;
  }
}

export function qualifyRules(message: string, load: Record<string, number> = {}): Qualification {
  const text = message.trim();
  const category = detectCategory(text);
  const budget = extractBudget(text);
  const area = extractArea(text);
  const timing = detectTiming(text);
  const financing = detectFinancing(text, category);
  const contact = extractContact(text);
  const name = extractName(text);

  const signals: string[] = [];
  let score = 25;
  if (timing) {
    score += timing.points;
    signals.push(`${timing.signal} (${timing.points >= 0 ? "+" : ""}${timing.points})`);
  }
  if (financing) {
    score += financing.points;
    signals.push(`${financing.label} (+${financing.points})`);
  }
  if (budget) {
    score += 8;
    signals.push(`Budget stated: ${budget} (+8)`);
  }
  if (area) {
    score += 6;
    signals.push(`Target area: ${area} (+6)`);
  }
  if (/\b\d\s?(bed|br|bd|bedroom)|yard|garage|units?\b|cap rate|kitchen|bath/i.test(text)) {
    score += 5;
    signals.push("Specific requirements (+5)");
  }
  if (contact.phone || contact.email) {
    score += 5;
    signals.push("Contact details included (+5)");
  }
  if (text.length < 25) {
    score -= 15;
    signals.push("Very short message (-15)");
  }
  score = Math.max(0, Math.min(100, Math.round(score)));
  const readiness = readinessFor(score);
  const { agent, reason } = routeLead(category, area, load);
  const facts = {
    name,
    budget,
    area,
    timeline: timing?.label,
    financing: financing?.label,
    phone: contact.phone,
    email: contact.email,
  };
  const summary = `${capitalize(readiness)} ${category}${area ? ` for ${area}` : ""}${budget ? `, ${budget}` : ""}${timing ? `, ${timing.label.toLowerCase()}` : ""}.`;
  return {
    score,
    category,
    readiness,
    agentId: agent.id,
    routingReason: reason,
    reply: draftReply({ category, readiness, facts }, agent),
    signals: signals.length ? signals : ["No strong buying signals found"],
    summary,
    facts,
  };
}

/** Turns an agent id from any source (model output included) into a known agent. */
export function safeAgent(id: string | undefined): Agent {
  return agentById(String(id ?? ""));
}
