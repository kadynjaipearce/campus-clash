import { expect, test } from "@playwright/test";

test("the inbox sorts by patient, urgency, collected and status in both directions", async ({ page }) => {
  await page.goto("/");
  const table = page.getByRole("table", { name: "Incoming reports" });
  const reportNames = () => table.getByRole("row").locator("td:nth-child(2)").allTextContents();

  await expect(table.getByRole("columnheader", { name: /Patient/ })).toHaveAttribute("aria-sort", "none");

  await table.getByRole("button", { name: /^Patient/ }).click();
  await expect(table.getByRole("columnheader", { name: /Patient/ })).toHaveAttribute("aria-sort", "ascending");
  await expect.poll(async () => (await reportNames())[0]).toBe("STI screen");
  await table.getByRole("button", { name: /^Patient/ }).click();
  await expect(table.getByRole("columnheader", { name: /Patient/ })).toHaveAttribute("aria-sort", "descending");
  await expect.poll(async () => (await reportNames())[0]).toBe("Colon resection");

  // Urgency starts descending: the most urgent report comes first.
  await table.getByRole("button", { name: /^Urgency/ }).click();
  await expect(table.getByRole("columnheader", { name: /Urgency/ })).toHaveAttribute("aria-sort", "descending");
  await expect.poll(async () => (await reportNames())[0]).toBe("Colon resection");
  await table.getByRole("button", { name: /^Urgency/ }).click();
  await expect(table.getByRole("columnheader", { name: /Urgency/ })).toHaveAttribute("aria-sort", "ascending");

  await table.getByRole("button", { name: /^Collected/ }).click();
  await expect(table.getByRole("columnheader", { name: /Collected/ })).toHaveAttribute("aria-sort", "descending");

  await table.getByRole("button", { name: /^Status/ }).click();
  await expect(table.getByRole("columnheader", { name: /Status/ })).toHaveAttribute("aria-sort", "descending");
  await expect(page.getByText(/sorted by status, descending/)).toBeVisible();
});

test("the inbox shows a colour key for the urgency levels", async ({ page }) => {
  await page.goto("/");
  const key = page.getByRole("list", { name: "Urgency key" });
  await expect(key).toBeVisible();
  await expect(key).toContainText("Critical");
  await expect(key).toContainText("High");
  await expect(key).toContainText("Medium");
  await expect(key).toContainText("Low");
  // The swatch carries the level as its title, so the colour is the accessible label.
  await expect(key.getByTitle("Critical")).toBeVisible();
});

test("the inbox lists reports most urgent first and opens one in review", async ({ page }) => {
  await page.goto("/");
  const table = page.getByRole("table", { name: "Incoming reports" });
  const rows = table.getByRole("row");

  await expect(rows).toHaveCount(7);
  await expect(rows.nth(1)).toContainText("MRSA, resistant to current antibiotic");
  await expect(rows.nth(1)).toContainText("Ruth Adeyemi");
  await expect(table.getByRole("row", { name: /Blood tests.*Ines Okafor.*4 to review/ })).toBeVisible();

  // Urgency comes from the reporter's open results and how long it has waited unsigned.
  await expect(table.getByRole("row", { name: /Wound culture/ })).toContainText("Medium");
  await expect(table.getByRole("row", { name: /Wound culture/ })).toContainText("Today unsigned");
  await expect(table.getByRole("row", { name: /Colon resection/ })).toContainText("Critical");
  await expect(table.getByRole("row", { name: /Colon resection/ })).toContainText("6 days unsigned");
  await expect(table.getByRole("row", { name: /STI screen/ })).toContainText("High");
  await expect(table.getByRole("row", { name: /Skin biopsy/ })).toContainText("Medium");
  await expect(table.getByRole("columnheader", { name: "Urgency" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start review" })).toHaveAttribute("href", "/review?report=wound");

  await table.getByRole("link", { name: "Blood tests" }).click();
  await expect(page).toHaveURL("/review?report=blood");
  await expect(page.getByRole("document", { name: "blood-panel.pdf document" }).locator("canvas")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Ferritin", exact: true })).toBeVisible();
});
