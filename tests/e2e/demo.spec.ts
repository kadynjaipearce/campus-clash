import { expect, test } from "@playwright/test";

test("the demo shows Marcus and his report, scans it on play, then opens his review", async ({ page }) => {
  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: "Marcus Bell" })).toBeVisible();
  await expect(page.getByText("Why it was ordered:")).toBeVisible();
  await expect(page.getByRole("list", { name: "Report pages" }).getByRole("listitem")).toHaveCount(10);
  // Nothing is read until the presenter presses play.
  await expect(page.getByRole("list", { name: "Lines that matter" })).toHaveCount(0);
  await expect(page.locator(".scan-sweep")).toHaveCount(0);

  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByText(/Reading page \d+ of 10/)).toBeVisible();
  await expect(page.getByText("Read every page.")).toBeVisible({ timeout: 15_000 });
  const lines = page.getByRole("list", { name: "Lines that matter" }).getByRole("listitem");
  await expect(lines).toHaveCount(2);
  await expect(lines.nth(0)).toContainText("Kidney function");
  await expect(lines.nth(0)).toContainText("Down from 68 to 54 since 28 Nov 2025.");
  await expect(lines.nth(0)).toContainText("On the report: eGFR (CKD-EPI 2021), 54 mL/min/1.73m2, range > 60, page 6");
  await expect(lines.nth(1)).toContainText("Bad cholesterol");
  await expect(lines.nth(1)).toContainText("Up from 3.9 to 4.9 since 28 Nov 2025.");
  await expect(page.getByText("Page 6 · flagged")).toBeVisible();

  await page.getByRole("link", { name: "Open the review" }).click();
  await expect(page).toHaveURL("/review?report=annual");
  await expect(page.getByRole("button", { name: /Sign off report \(4 left\)/ })).toBeVisible();
});

test("play starts Marcus's review fresh after an earlier run", async ({ page }) => {
  await page.goto("/review?report=annual");
  await page.getByRole("list", { name: "Results" }).getByRole("button", { name: /^Result \d+: Vitamin D/ }).click();
  await page.getByRole("group", { name: "Decision for Vitamin D" }).getByRole("button", { name: "Acknowledge" }).click();
  await expect(page.getByRole("button", { name: /Sign off report \(3 left\)/ })).toBeVisible();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByText("Read every page.")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".scan-sweep")).toHaveCount(0);
  await page.getByRole("link", { name: "Open the review" }).click();
  await expect(page.getByRole("button", { name: /Sign off report \(4 left\)/ })).toBeVisible();
});
