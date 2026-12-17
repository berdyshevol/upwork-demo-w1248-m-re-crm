import { expect, test } from "@playwright/test";

for (const path of ["/", "/leads", "/pipeline", "/transactions"]) {
  test(`${path} has no horizontal page scroll at 390px @mobile-only`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("main")).not.toContainText("Loading sample data");
    const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    expect(iw).toBe(390);
    expect(sw).toBeLessThanOrEqual(iw);
  });
}

test("on mobile the paste-a-lead form comes before the inbox @mobile-only", async ({ page }) => {
  await page.goto("/leads");
  const form = await page.getByRole("button", { name: "Qualify lead" }).boundingBox();
  const inbox = await page.getByRole("list", { name: "Lead inbox" }).boundingBox();
  expect(form!.y).toBeLessThan(inbox!.y);
  expect(form!.y).toBeLessThan(844);
});
