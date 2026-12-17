import { expect, test } from "@playwright/test";

test("a deal shows its checklist, deadline timeline and reminders; collecting a document updates all three @mobile", async ({ page }) => {
  await page.goto("/transactions");
  await expect(page.getByTestId("deal-address")).toHaveText("1420 Magnolia Ave, Riverside");
  await expect(page.getByTestId("doc-progress")).toContainText("5 of 11 collected");
  await expect(page.getByTestId("doc-status-purchase")).toHaveText("collected");
  await expect(page.getByTestId("doc-status-appraisal")).toHaveText("missing");
  await expect(page.getByTestId("doc-repair")).toContainText("overdue 1d");
  for (const label of ["Inspection deadline", "Appraisal due", "Financing contingency", "Closing"]) {
    await expect(page.getByTestId("deal-detail").getByText(label).filter({ visible: true }).first()).toBeVisible();
  }
  const reminders = page.getByTestId("reminders");
  await expect(reminders).toContainText("Overdue 1d: Repair request / addendum");
  await expect(reminders).toContainText("Appraisal due in 9 days");

  await page.getByTestId("doc-repair").getByRole("button", { name: "Mark collected" }).click();
  await expect(page.getByTestId("doc-status-repair")).toHaveText("collected");
  await expect(page.getByTestId("doc-progress")).toContainText("6 of 11 collected");
  await expect(reminders).not.toContainText("Repair request");
  await expect(page.getByTestId("deal-activity")).toContainText("Repair request / addendum marked collected");
});

test("the listing-side deal flags its overdue appraisal and a reminder can be sent now", async ({ page }) => {
  await page.goto("/transactions");
  await page.getByTestId("deal-tab-d-2").click();
  await expect(page.getByTestId("deal-address")).toHaveText("77 Lakeshore Dr, Lakeview");
  await expect(page.getByTestId("ms-appraisal")).toHaveText("Overdue 3d");
  await expect(page.getByTestId("ms-inspection")).toHaveText("Done");
  const first = page.getByTestId("reminders").locator("li").first();
  await expect(first).toContainText("Today");
  await first.getByRole("button", { name: "Send now" }).click();
  await expect(page.getByTestId("deal-activity").locator("li").first()).toContainText("(simulated)");
});
