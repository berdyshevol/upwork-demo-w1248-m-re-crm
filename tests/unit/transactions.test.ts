import { describe, expect, it } from "vitest";
import { sendReminderNow, setDocStatus, toggleMilestone } from "@/lib/deals";
import { seedState } from "@/lib/seed";
import { docProgress, milestoneStatus, standardMilestones, upcomingReminders } from "@/lib/transactions";

describe("deadlines", () => {
  it("derives inspection/appraisal/financing/closing from the contract date", () => {
    expect(standardMilestones(-12).map((m) => m.day)).toEqual([-12, -2, 9, 18, 33]);
  });
  it("marks a past, unfinished milestone overdue", () => {
    const d2 = seedState().deals[1];
    expect(milestoneStatus(d2.milestones.find((m) => m.key === "appraisal")!)).toBe("overdue");
    expect(milestoneStatus(d2.milestones.find((m) => m.key === "inspection")!)).toBe("done");
  });
});

describe("reminders", () => {
  it("escalates overdue items today, schedules the rest 3 days ahead, soonest first", () => {
    const d1 = seedState().deals[0];
    const r = upcomingReminders(d1);
    expect(r[0].day).toBe(0);
    expect(r[0].urgent).toBe(true);
    expect(r.some((x) => /Repair request/.test(x.text) && x.urgent)).toBe(true);
    const appraisal = r.find((x) => x.id.endsWith("ms-appraisal"))!;
    expect(appraisal.day).toBe(6);
    for (let i = 1; i < r.length; i++) expect(r[i].day).toBeGreaterThanOrEqual(r[i - 1].day);
    expect(r.every((x) => x.day <= 14)).toBe(true);
  });
  it("stops reminding about a document once it is collected", () => {
    const s = setDocStatus(seedState(), "d-1", "repair", "collected");
    expect(upcomingReminders(s.deals[0]).some((x) => x.id.endsWith("doc-repair"))).toBe(false);
    expect(docProgress(s.deals[0]).collected).toBe(docProgress(seedState().deals[0]).collected + 1);
    expect(s.deals[0].activity.at(-1)!.text).toMatch(/marked collected/);
  });
  it("logs manual sends and milestone toggles to deal activity", () => {
    const s0 = seedState();
    const r = upcomingReminders(s0.deals[0])[0];
    expect(sendReminderNow(s0, "d-1", r).deals[0].activity.at(-1)!.text).toMatch(/simulated/);
    const t = toggleMilestone(s0, "d-2", "appraisal");
    expect(t.deals[1].milestones.find((m) => m.key === "appraisal")!.done).toBe(true);
  });
});
