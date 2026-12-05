import { expect, test } from "@playwright/test";

test("top bar navigates between pages and marks the current one", async ({ page }) => {
  await page.goto("/");

  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Inbox" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Inbox", exact: true })).toBeVisible();

  await nav.getByRole("link", { name: "Review" }).click();
  await expect(page).toHaveURL("/review");
  await expect(page.getByRole("heading", { name: "Review", exact: true })).toBeAttached();
  await expect(nav.getByRole("link", { name: "Review" })).toHaveAttribute("aria-current", "page");

  await nav.getByRole("link", { name: "Patients" }).click();
  await expect(page).toHaveURL("/patients");
  await expect(page.getByRole("heading", { name: "Patients" })).toBeVisible();

  await nav.getByRole("link", { name: "Inbox" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Inbox", exact: true })).toBeVisible();
});

test("top bar fits a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
