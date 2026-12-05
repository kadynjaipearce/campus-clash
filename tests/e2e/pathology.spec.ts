import { expect, test } from "@playwright/test";

test("a reviewer resolves only the proposed blood count match", async ({ page }) => {
  await page.goto("/inbox");
  const status = page.getByRole("status");
  const confirmMatch = page.getByRole("button", { name: "Confirm match" });
  const leaveOpen = page.getByRole("button", { name: "Leave open" });

  await expect(page.getByText("Matched by test name and order number.")).toBeVisible();
  await expect(status).toHaveText("2 tests still open: Full blood count and HbA1c");
  await expect(page.getByText("Test: Complete blood count")).toBeVisible();
  await expect(page.getByText("Order: Not provided")).toBeVisible();

  await confirmMatch.click();
  await expect(status).toHaveText("1 test still open: HbA1c");
  await expect(page.getByText("Received for this request. Reviewer confirmed the match.")).toBeVisible();
  await expect(page.getByText("No matching report in the documents provided.")).toBeVisible();
  await expect(page.getByText("The demo does not interpret results or mark them clinically reviewed.", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: "Previous visit" }).click();
  await expect(page.getByText("Collected: 12 November 2026")).toBeVisible();
  await expect(confirmMatch).toBeDisabled();
  await leaveOpen.click();
  await expect(status).toHaveText("2 tests still open: Full blood count and HbA1c");
  await expect(page.getByText("Left open by reviewer.")).toBeVisible();

  await page.getByRole("button", { name: "Current visit" }).click();
  await expect(page.getByText("Awaiting reviewer decision.")).toBeVisible();
  await expect(confirmMatch).toBeEnabled();
});

test("the inbox filters investigations and keeps match decisions separate", async ({ page }) => {
  await page.goto("/inbox");
  const queue = page.getByRole("list", { name: "Requests" });
  const status = page.getByRole("status");

  await expect(queue.getByRole("button")).toHaveCount(5);
  await page.getByRole("button", { name: "Imaging", exact: true }).click();
  await expect(queue.getByRole("button")).toHaveCount(2);
  await expect(page.getByText("Test: Chest radiograph")).toBeVisible();
  await page.getByRole("button", { name: "Confirm match" }).click();
  await expect(status).toHaveText("All requested reports matched");
  await expect(queue.getByRole("button", { name: /Chest X-ray.*Reports matched/ })).toBeVisible();

  await queue.getByRole("button", { name: /Abdominal ultrasound/ }).click();
  await expect(status).toHaveText("1 test still open: Abdominal ultrasound");
  await expect(page.getByText("No reports attached to this demo request.")).toBeVisible();

  await page.getByRole("button", { name: "Diagnostics", exact: true }).click();
  await expect(queue.getByRole("button")).toHaveCount(2);
  await expect(status).toHaveText("1 test still open: 12-lead ECG");
  await expect(page.getByText("Test: 12-lead electrocardiogram")).toBeVisible();
  await queue.getByRole("button", { name: /Spirometry/ }).click();
  await expect(status).toHaveText("All requested reports matched");
  await expect(page.getByRole("button", { name: "Confirm match" })).toHaveCount(0);

  await page.getByRole("button", { name: "Imaging", exact: true }).click();
  await queue.getByRole("button", { name: /Chest X-ray/ }).click();
  await expect(page.getByText("Received for this request. Reviewer confirmed the match.")).toBeVisible();
});
