import { expect, test } from "@playwright/test";

test("home page renders the title and tagline", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Campus Clash" })).toBeVisible();
  await expect(page.getByText("Humans in the loop")).toBeVisible();
});
