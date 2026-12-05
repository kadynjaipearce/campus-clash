import { expect, test } from "@playwright/test";

test("home page renders the title and tagline", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Campus Clash" })).toBeVisible();
  await expect(page.getByText("Humans in the loop")).toBeVisible();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`home page fits a narrow ${colorScheme} viewport`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    await expect(page.getByRole("heading", { name: "Campus Clash" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByText("Humans in the loop")).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}
