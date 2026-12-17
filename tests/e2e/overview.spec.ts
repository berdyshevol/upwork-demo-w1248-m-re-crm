import { expect, test } from "@playwright/test";

test("overview maps the three JD features, labels sample data and links the author @mobile", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "AI lead qualification", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Intelligent CRM" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Transaction coordination" })).toBeVisible();
  await expect(page.getByText("How this maps to your MVP scope")).toBeVisible();
  await expect(page.getByText(/SAMPLE data/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Oleg Berdyshev" })).toHaveAttribute("href", "https://oleg-berdyshev.vercel.app");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("feature CTAs open each module", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("cta-1").click();
  await expect(page.getByRole("heading", { name: "AI lead qualification" })).toBeVisible();
  await page.goto("/");
  await page.getByTestId("cta-2").click();
  await expect(page.getByRole("heading", { name: "CRM pipeline" })).toBeVisible();
  await page.goto("/");
  await page.getByTestId("cta-3").click();
  await expect(page.getByRole("heading", { name: "Transaction coordination" })).toBeVisible();
});
