import { expect, test } from "@playwright/test";

test("qualifies an inbox lead with the fallback when the shared model is off, then adds it to the pipeline", async ({ page }) => {
  await page.goto("/leads");
  await page.getByTestId("inbox-in-1").click();
  await page.getByRole("button", { name: "Qualify lead" }).click();
  const r = page.getByTestId("qualification");
  await expect(page.getByTestId("lead-category")).toHaveText("buyer");
  await expect(page.getByTestId("lead-readiness")).toHaveText("hot");
  const score = Number(await page.getByTestId("lead-score").textContent());
  expect(score).toBeGreaterThanOrEqual(80);
  await expect(page.getByTestId("routed-agent")).toHaveText("Maya Torres");
  await expect(page.getByTestId("routing-reason")).toContainText("Riverside");
  await expect(page.getByTestId("suggested-reply")).toHaveValue(/Hi Alicia/);
  await expect(page.getByTestId("result-source")).toHaveText("Rules engine (deterministic)");
  await expect(page.getByTestId("fallback-note")).toContainText("Shared AI is off");
  await expect(r).toBeVisible();

  await page.getByRole("button", { name: "Send reply and add to pipeline" }).click();
  await expect(page.getByTestId("added-note")).toBeVisible();
  await expect(page.getByTestId("inbox-in-1")).toContainText("In pipeline");
  await page.getByRole("link", { name: "Open contact in pipeline" }).click();
  const drawer = page.getByTestId("contact-drawer");
  await expect(drawer).toContainText("Alicia Moreno");
  await expect(drawer.getByTestId("timeline")).toContainText("Lead captured from web form");
  await expect(drawer.getByTestId("timeline")).toContainText("Rules engine scored");
  await expect(drawer.getByTestId("timeline")).toContainText("Email sent (simulated): First reply to new lead");
  await expect(page.getByTestId("column-New")).toContainText("Alicia Moreno");
});

test("qualifies a pasted SMS from an investor and routes it to the investor specialist", async ({ page }) => {
  await page.goto("/leads");
  await page.getByLabel("Channel").selectOption("SMS");
  await page.getByLabel("Lead message").fill("Cash investor here, looking for a fourplex in Westbank with 8% cap rate, can close in 2 weeks. 555-0199");
  await page.getByRole("button", { name: "Qualify lead" }).click();
  await expect(page.getByTestId("lead-category")).toHaveText("investor");
  await expect(page.getByTestId("routed-agent")).toHaveText("Priya Shah");
  await expect(page.getByTestId("routing-reason")).toContainText("Westbank");
});

test("a browsing lead comes out cold", async ({ page }) => {
  await page.goto("/leads");
  await page.getByTestId("inbox-in-5").click();
  await page.getByRole("button", { name: "Qualify lead" }).click();
  await expect(page.getByTestId("lead-readiness")).toHaveText("cold");
});

// what the server returns after parsing the model's JSON (raw text never reaches the browser)
const QUAL = {
  score: 77,
  category: "buyer",
  readiness: "hot",
  agentId: "jordan",
  routingReason: "Relocation buyer, Jordan covers Lakeview",
  summary: "Relocating buyer with a firm date.",
  signals: ["Relocating", "Pre-approved"],
  facts: { name: "Alicia", budget: "$425k", area: "Riverside" },
  reply: "Hi Alicia, MODEL REPLY. Jordan Ellis, Harborline Realty",
};

test("the model answer replaces the rules result when the shared model responds", async ({ page }) => {
  const handle = "4f7c2a10-1234-4abc-8def-0123456789ab";
  await page.route("**/api/qualify", (r) => r.fulfill({ json: { id: handle } }));
  let polls = 0;
  await page.route(`**/api/qualify/${handle}`, (r) =>
    r.fulfill({ json: ++polls < 2 ? { status: "running" } : { status: "done", parsed: true, qualification: QUAL } }),
  );
  await page.goto("/leads");
  await page.getByTestId("inbox-in-1").click();
  await page.getByRole("button", { name: "Qualify lead" }).click();
  await expect(page.getByTestId("result-source")).toHaveText("AI model, shared", { timeout: 15_000 });
  await expect(page.getByTestId("lead-score")).toHaveText("77");
  await expect(page.getByTestId("routed-agent")).toHaveText("Jordan Ellis");
  await expect(page.getByTestId("suggested-reply")).toHaveValue(/MODEL REPLY/);
  await expect(page.getByTestId("ai-status")).toContainText("Rules engine said");
});

test("a malformed model answer keeps the rules result instead of breaking", async ({ page }) => {
  const handle = "5f7c2a10-1234-4abc-8def-0123456789ab";
  await page.route("**/api/qualify", (r) => r.fulfill({ json: { id: handle } }));
  await page.route(`**/api/qualify/${handle}`, (r) => r.fulfill({ json: { status: "done", parsed: false, qualification: { ...QUAL, score: 1 } } }));
  await page.goto("/leads");
  await page.getByRole("button", { name: "Qualify lead" }).click();
  await expect(page.getByTestId("fallback-note")).toContainText("could not be read", { timeout: 15_000 });
  await expect(page.getByTestId("result-source")).toHaveText("Rules engine (deterministic)");
  await expect(page.getByTestId("routed-agent")).toBeVisible();
});

test("the qualify API refuses empty input and reports the shared model off without a gateway", async ({ request }) => {
  expect((await request.post("/api/qualify", { data: { message: "" } })).status()).toBe(400);
  const off = await request.post("/api/qualify", { data: { message: "pre-approved buyer" } });
  expect(off.status()).toBe(503);
  expect((await off.json()).reason).toBe("off");
  expect((await request.post("/api/qualify", { data: { message: "x".repeat(2001) } })).status()).toBe(413);
  expect((await request.post("/api/qualify/not-a-handle", { data: { message: "hi" } })).status()).toBe(404);
  expect((await request.get("/api/qualify/not-a-handle")).status()).toBe(405);
});
