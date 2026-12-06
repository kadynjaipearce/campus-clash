import { expect, test } from "@playwright/test";

test("the summary tab shows the model summary for every report", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "Summary" }).click();
  await expect(page).toHaveURL("/summary");
  await expect(page.getByRole("heading", { name: "Summary", exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Summary" })).toHaveAttribute("aria-current", "page");

  const cards = page.getByRole("list", { name: "Report summaries" }).getByRole("listitem");
  await expect(cards).toHaveCount(6);
  await expect(cards.first()).toContainText("Wound culture");
  await expect(cards.first()).toContainText("resistant to flucloxacillin");
  await expect(cards.first()).toContainText("Ruth Adeyemi");

  await page.getByRole("link", { name: "Open Blood tests in review" }).click();
  await expect(page).toHaveURL("/review?report=blood");
});
