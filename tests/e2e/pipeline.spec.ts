import { expect, test } from "@playwright/test";

test("all six stage columns fit a 1440px screen", async ({ page }) => {
  await page.goto("/pipeline");
  for (const s of ["New", "Contacted", "Showing", "Offer", "Under contract", "Closed"]) {
    const box = await page.getByTestId(`column-${s}`).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x + box!.width).toBeLessThanOrEqual(1440);
  }
});

test("moving a card updates its column, timeline and drafted follow-up, and survives a reload", async ({ page }) => {
  await page.goto("/pipeline");
  await page.getByTestId("card-c-1").click();
  const drawer = page.getByTestId("contact-drawer");
  await expect(drawer.getByTestId("followup-subject")).toHaveText("Your Oak Park search");
  await drawer.getByRole("group", { name: "Move to stage" }).getByRole("button", { name: "Showing" }).click();
  await expect(drawer.getByTestId("timeline").locator("li").first()).toContainText("Stage changed: New -> Showing");
  await expect(drawer.getByTestId("followup-subject")).toHaveText("After the showing");
  await expect(page.getByTestId("column-Showing")).toContainText("Marcus Hale");
  await page.reload();
  await expect(page.getByTestId("column-Showing")).toContainText("Marcus Hale");
  await page.goto("/pipeline");
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(page.getByTestId("column-New")).toContainText("Marcus Hale");
});

test("drag and drop moves a card between stages", async ({ page }) => {
  await page.goto("/pipeline");
  await page.getByTestId("card-c-2").dragTo(page.getByTestId("column-Contacted"));
  await expect(page.getByTestId("column-Contacted")).toContainText("Grace Kim");
  await page.getByTestId("card-c-2").click();
  await expect(page.getByTestId("timeline").locator("li").first()).toContainText("Stage changed: New -> Contacted");
});

test("a quiet contact is flagged and sending the drafted follow-up clears the flag", async ({ page }) => {
  await page.goto("/pipeline");
  const card = page.getByTestId("card-c-3");
  await expect(card.getByTestId("due-flag")).toContainText("5d quiet");
  const before = Number(await page.getByTestId("followups-due").textContent());
  await card.click();
  await expect(page.getByTestId("followup-body")).toHaveValue(/it's been 5 days/);
  await page.getByRole("button", { name: "Send follow-up" }).click();
  await expect(page.getByTestId("timeline").locator("li").first()).toContainText("Email sent (simulated)");
  await expect(card.getByTestId("due-flag")).toHaveCount(0);
  await expect(page.getByTestId("followups-due")).toHaveText(String(before - 1));
});

test("reaching Under contract opens a transaction file", async ({ page }) => {
  await page.goto("/pipeline?c=c-7");
  await page.getByRole("group", { name: "Move to stage" }).getByRole("button", { name: "Under contract" }).click();
  await expect(page.getByTestId("timeline")).toContainText("Transaction file opened");
  await page.getByTestId("deal-link").click();
  await expect(page.getByTestId("deal-address")).toContainText("New contract, Oak Park");
  await expect(page.getByTestId("doc-progress")).toContainText("0 of 11 collected");
});
