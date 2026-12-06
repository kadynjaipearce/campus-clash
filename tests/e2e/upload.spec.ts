import { existsSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// The full upload calls Claude through OpenRouter, so it runs only when a key is in .env.
const hasKey = existsSync(".env") && /^OPENROUTER_API_KEY=\S+/m.test(readFileSync(".env", "utf8"));

async function fill(page: Page, pdf: string) {
  await page.getByLabel("Your notes").fill([
    "e2e-Ines Okafor, 34, female",
    "Tired for three months and a family history of type 2 diabetes.",
    "Last visit: ferritin 25 and low, HbA1c 44. Started oral iron, recheck in three months.",
    "Iron deficiency improving on oral iron. Recheck ferritin and HbA1c.",
  ].join("\n"));
  await page.getByLabel("Lab report PDF").setInputFiles(`public/reports/${pdf}`);
}

test("the upload page is in the top bar and only scans once the form is filled", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Upload" }).click();
  await expect(page).toHaveURL("/upload");
  await expect(page.getByRole("heading", { name: "Upload a lab report" })).toBeVisible();
  const scan = page.getByRole("button", { name: "Scan and open report" });
  await expect(scan).toBeDisabled();
  await fill(page, "blood-panel.pdf");
  await expect(scan).toBeEnabled();
});

test("a written report with no results table is turned away without an AI call", async ({ page }) => {
  let aiCalls = 0;
  page.on("request", (r) => { if (r.method() === "POST" && r.headers()["next-action"]) aiCalls++; });
  await page.goto("/upload");
  await fill(page, "skin-biopsy.pdf");
  await page.getByRole("button", { name: "Scan and open report" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "No results table" })).toHaveText("No results table found in this PDF. RedReports reads number tables such as blood tests, not written reports like a biopsy.");
  await expect(page).toHaveURL("/upload");
  expect(aiCalls).toBe(0);
});

test("a blood test PDF is scanned by Claude and opens in the review with every lab flag", async ({ page }) => {
  test.skip(!hasKey, "needs OPENROUTER_API_KEY in .env");
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/upload");
  await fill(page, "blood-panel.pdf");
  await page.getByRole("button", { name: "Scan and open report" }).click();
  await expect(page.getByText(/Claude is checking \d+ results from \d+ pages/)).toBeVisible();

  await expect(page).toHaveURL(/\/review\?report=upload-\d+$/, { timeout: 90_000 });
  await expect(page.getByText("Blood panel", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/e2e-Ines Okafor/).first()).toBeVisible();
  // The three results the lab flagged are always there, whether Claude chose them or they were added back,
  // and each is highlighted on its line in the uploaded PDF.
  for (const flagged of [/12 ug\/L\. Lab flag: Low/, /14 %\. Lab flag: Low/, /48 mmol\/mol\. Lab flag: High/]) {
    await expect(page.getByRole("button", { name: flagged })).toHaveCount(1, { timeout: 15_000 });
  }
  await expect(page.getByRole("button", { name: /Sign off report \(\d+ left\)/ })).toBeVisible();
  // The uploaded PDF itself is shown.
  await expect(page.getByRole("document").first()).toBeVisible();
  expect(errors).toEqual([]);
});
