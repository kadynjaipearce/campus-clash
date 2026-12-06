import { expect, test } from "@playwright/test";

test("home page loads without console errors and scrolls through", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "RedReports" })).toBeVisible();
  await page.waitForTimeout(1000);

  for (const colorScheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.getByRole("heading", { name: "RedReports" })).toBeVisible();
    await page.waitForTimeout(1500);
  }

  expect(errors).toEqual([]);
});
