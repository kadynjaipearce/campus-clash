import { expect, test } from "@playwright/test";

test("the inbox lists incoming reports and opens one in review", async ({ page }) => {
  await page.goto("/inbox");
  const table = page.getByRole("table", { name: "Incoming reports" });

  await expect(table.getByRole("link", { name: "STI screen" })).toBeVisible();
  await expect(table.getByRole("row", { name: /Blood tests.*2 flagged/ })).toBeVisible();

  await table.getByRole("link", { name: "Blood tests" }).click();
  await expect(page).toHaveURL("/?report=blood");
  await expect(page.getByRole("document", { name: "blood-panel.pdf document" }).locator("canvas")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Ferritin", exact: true })).toBeVisible();
});
