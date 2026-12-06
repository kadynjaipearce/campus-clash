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

  // The patient name covers the whole row, so a click anywhere on it opens that patient's report.
  const status = await page.getByRole("row", { name: /Ruth Adeyemi/ }).getByRole("cell").nth(2).boundingBox();
  await page.mouse.click(status!.x + status!.width / 2, status!.y + status!.height / 2);
  await expect(page).toHaveURL("/review?report=wound");

  await page.goto("/patients");
  await page.getByRole("link", { name: "Blood tests" }).click();
  await expect(page).toHaveURL("/review?report=blood");
});

test("all patients filter adds the patients with nothing pending", async ({ page }) => {
  await page.goto("/patients");

  await page.getByRole("button", { name: "All patients" }).click();
  await expect(page.getByRole("row")).toHaveCount(8);
  await expect(page.getByText("7 patients shown", { exact: false })).toBeVisible();
  await expect(page.getByText("Daniel Cho")).toBeVisible();
  await expect(page.getByText("Up to date")).toHaveCount(1);
});

test("the search box narrows the list by name or patient ID", async ({ page }) => {
  await page.goto("/patients");
  const search = page.getByLabel("Search patients");

  await search.fill("ruth");
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(page.getByText("Ruth Adeyemi")).toBeVisible();
  await expect(page.getByText("Aisha Rahman")).toHaveCount(0);
  await expect(page.getByText("1 patient shown", { exact: false })).toBeVisible();

  await search.fill("p-04");
  await expect(page.getByRole("row", { name: /Tomas Lindqvist/ })).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(2);

  await search.fill("zzz");
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(page.getByText("No patients match", { exact: false })).toBeVisible();

  await search.fill("");
  await expect(page.getByRole("row")).toHaveCount(7);
});

test("patients page fits a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/patients");
  await expect(page.getByRole("table")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
