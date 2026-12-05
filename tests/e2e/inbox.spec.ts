import { expect, test } from "@playwright/test";

test("the inbox lists reports most urgent first and opens one in review", async ({ page }) => {
  await page.goto("/");
  const table = page.getByRole("table", { name: "Incoming reports" });
  const rows = table.getByRole("row");

  await expect(rows).toHaveCount(7);
  await expect(rows.nth(1)).toContainText("MRSA, resistant to current antibiotic");
  await expect(rows.nth(1)).toContainText("Ruth Adeyemi");
  await expect(table.getByRole("row", { name: /Blood tests.*Ines Okafor.*4 to review/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start review" })).toHaveAttribute("href", "/review?report=wound");

  await table.getByRole("link", { name: "Blood tests" }).click();
  await expect(page).toHaveURL("/review?report=blood");
  await expect(page.getByRole("document", { name: "blood-panel.pdf document" }).locator("canvas")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Ferritin", exact: true })).toBeVisible();
});
