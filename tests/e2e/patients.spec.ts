import { expect, test } from "@playwright/test";

test("patients page lists patients with reports pending a check", async ({ page }) => {
  await page.goto("/patients");

  await expect(page.getByRole("heading", { name: "Patients", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pending report checks" })).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(4);
  await expect(page.getByText("3 patients shown.")).toBeVisible();

  await expect(page.getByText("Aisha Rahman")).toBeVisible();
  await expect(page.getByText("Marcus Bell")).toBeVisible();
  await expect(page.getByText("Tomas Lindqvist")).toBeVisible();
  await expect(page.getByText("Ines Okafor")).toHaveCount(0);
  await expect(page.getByText("Check reports")).toHaveCount(3);
});

test("all patients filter adds the patients with nothing pending", async ({ page }) => {
  await page.goto("/patients");

  await page.getByRole("button", { name: "All patients" }).click();
  await expect(page.getByRole("heading", { name: "All patients" })).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(6);
  await expect(page.getByText("5 patients shown.")).toBeVisible();
  await expect(page.getByText("Ines Okafor")).toBeVisible();
  await expect(page.getByText("Grace Whitfield")).toBeVisible();
  await expect(page.getByText("Up to date")).toHaveCount(2);
});

test("patients page fits a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/patients");
  await expect(page.getByRole("table")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
