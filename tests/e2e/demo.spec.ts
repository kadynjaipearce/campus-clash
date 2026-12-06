import { expect, test, type Page } from "@playwright/test";
import saved from "../../src/app/demo/ai-scan-annual.json";

const SCAN_DONE = { timeout: 30_000 };

// The demo is run live on stage, so any browser error during it fails the test.
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
}

const bigPage = (page: Page) => page.locator("canvas[aria-label$='of the lab report']");
const cards = (page: Page) => page.getByRole("list", { name: "Found in the report" }).locator("li.demo-pop");

test("step 1 shows the patient, step 2 scans one page at a time, step 3 opens his review", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/demo");

  // Step 1: the patient and why the report was ordered, before any reading.
  await expect(page.getByRole("heading", { name: "Marcus Bell" })).toBeVisible();
  await expect(page.getByText("Why it was ordered")).toBeVisible();
  await expect(page.getByText("Type 2 diabetes, diet controlled.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Demo steps" }).getByText("Patient")).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("list", { name: "Found in the report" })).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Report pages" })).toHaveCount(0);

  // Step 2: one large page at a time, in order.
  await page.getByRole("button", { name: "Scan the report" }).click();
  await expect(page.getByRole("list", { name: "Report pages" }).getByRole("listitem")).toHaveCount(10);
  await expect(bigPage(page)).toHaveAttribute("aria-label", "Page 1 of the lab report");
  await expect(page.getByText("Reading page 1 of 10")).toBeVisible();

  // Findings arrive with their page: on page 5 only the page 3 and 4 results are out.
  await expect(bigPage(page)).toHaveAttribute("aria-label", "Page 5 of the lab report", SCAN_DONE);
  await expect(cards(page)).toHaveCount(2);

  await expect(page.getByText("Read every page.")).toBeVisible(SCAN_DONE);
  // Every finding in the saved AI scan is shown, in page order, with the values read from the PDF.
  await expect(page.getByText("Chosen and explained by Claude Sonnet 5.5. Every value checked against the PDF.")).toBeVisible();
  await expect(cards(page)).toHaveCount(saved.findings.length);
  for (const f of saved.findings) await expect(cards(page).getByText(f.title, { exact: true })).toHaveCount(1);
  await expect(cards(page).nth(0)).toContainText("Normal");
  await expect(cards(page).nth(0)).toContainText("On the report: Albumin to creatinine ratio, 2.0 mg/mmol, range < 2.5, page 3");
  await expect(cards(page).nth(1)).toContainText("Note conflict");
  await expect(cards(page).nth(1)).toContainText('The notes say "Type 2 diabetes, diet controlled."');
  await expect(cards(page).nth(2)).toContainText("Low");
  await expect(cards(page).nth(2)).toContainText("On the report: eGFR (CKD-EPI 2021), 54 mL/min/1.73m2, range > 60, page 6");
  await expect(cards(page).nth(3)).toContainText("High");
  await expect(cards(page).nth(3)).toContainText("On the report: LDL cholesterol (calculated), 4.9 mmol/L, range < 3.5, page 6");
  await expect(page.getByText("Page 3 · normal")).toHaveCount(1);
  await expect(page.getByText("Page 4 · note conflict")).toHaveCount(1);
  await expect(page.getByText("Page 6 · flagged")).toHaveCount(1);

  const knows = page.getByRole("list", { name: "What the doctor now knows" }).getByRole("listitem");
  await expect(knows).toHaveCount(saved.knows.length);
  await expect(knows.nth(0)).toHaveText(saved.knows[0].text);

  // The finished scan rests on the flagged page, and the presenter can show any page with its results marked on their rows.
  const marks = page.locator("section[aria-label='The lab report'] div.demo-pop");
  await expect(bigPage(page)).toHaveAttribute("aria-label", "Page 6 of the lab report");
  // Page 6: two lab flags and three normal results (potassium, thyroid, vitamin D).
  await expect(marks).toHaveCount(5);
  await page.getByRole("button", { name: "Show page 4" }).click();
  await expect(bigPage(page)).toHaveAttribute("aria-label", "Page 4 of the lab report");
  await expect(marks).toHaveCount(1);
  await page.getByRole("button", { name: "Show page 1", exact: true }).click();
  await expect(marks).toHaveCount(0);

  // Step 3: the review starts with all six results to decide.
  await page.getByRole("link", { name: "Open the review" }).click();
  await expect(page).toHaveURL("/review?report=annual&nav=closed");
  // The presenter lands on the report alone, with the reports list collapsed.
  await expect(page.getByRole("button", { name: "Expand reports" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Sign off report \(6 left\)/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test("going back to the patient mid-scan and scanning again starts over cleanly", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/demo");
  await page.getByRole("button", { name: "Scan the report" }).click();
  await expect(page.getByText("Reading page 3 of 10")).toBeVisible(SCAN_DONE);

  await page.getByRole("button", { name: "Patient" }).click();
  await expect(page.getByRole("heading", { name: "Marcus Bell" })).toBeVisible();
  await page.getByRole("button", { name: "Scan the report" }).click();
  await expect(page.getByText("Reading page 1 of 10")).toBeVisible();

  await expect(page.getByText("Read every page.")).toBeVisible(SCAN_DONE);
  await page.getByRole("button", { name: "Scan again" }).click();
  await expect(page.getByText("Reading page 1 of 10")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the review" })).toHaveCount(0);
  await expect(page.getByText("Read every page.")).toBeVisible(SCAN_DONE);
  await expect(cards(page)).toHaveCount(saved.findings.length);
  expect(errors).toEqual([]);
});

test("scanning starts Marcus's review fresh after an earlier run", async ({ page }) => {
  await page.goto("/review?report=annual");
  await page.getByRole("list", { name: "Results" }).getByRole("button", { name: /^Result \d+: Vitamin D/ }).click();
  await page.getByRole("group", { name: "Decision for Vitamin D" }).getByRole("button", { name: "Acknowledge" }).click();
  await expect(page.getByRole("button", { name: /Sign off report \(5 left\)/ })).toBeVisible();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo");
  await page.getByRole("button", { name: "Scan the report" }).click();
  await expect(page.getByText("Read every page.")).toBeVisible(SCAN_DONE);
  await expect(page.locator(".scan-sweep")).toHaveCount(0);
  await page.getByRole("link", { name: "Open the review" }).click();
  await expect(page.getByRole("button", { name: /Sign off report \(6 left\)/ })).toBeVisible();
});
