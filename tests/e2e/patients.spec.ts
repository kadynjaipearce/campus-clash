import { expect, test } from "@playwright/test";

test("patients page lists patients with reports pending a check", async ({ page }) => {
  await page.goto("/patients");

  await expect(page.getByRole("heading", { name: "Patients", level: 2 })).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(7);
  await expect(page.getByText("6 patients shown", { exact: false })).toBeVisible();

  await expect(page.getByText("Aisha Rahman")).toBeVisible();
  await expect(page.getByText("Ruth Adeyemi")).toBeVisible();
  await expect(page.getByText("Daniel Cho")).toHaveCount(0);
  await expect(page.getByText("1 report to review", { exact: true })).toHaveCount(6);

  await page.getByRole("link", { name: "Wound culture" }).click();
  await expect(page).toHaveURL("/review?report=wound");
});

test("all patients filter adds the patients with nothing pending", async ({ page }) => {
  await page.goto("/patients");

  await page.getByRole("button", { name: "All patients" }).click();
  await expect(page.getByRole("row")).toHaveCount(8);
  await expect(page.getByText("7 patients shown", { exact: false })).toBeVisible();
  await expect(page.getByText("Daniel Cho")).toBeVisible();
  await expect(page.getByText("Up to date")).toHaveCount(1);
});

test("patients page fits a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/patients");
  await expect(page.getByRole("table")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
