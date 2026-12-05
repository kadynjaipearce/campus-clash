import { expect, test, type Locator, type Page } from "@playwright/test";

async function seenIn(mark: Locator, doc: Locator) {
  const [m, d] = await Promise.all([mark.boundingBox(), doc.boundingBox()]);
  return Boolean(m && d && m.y >= d.y && m.y + m.height <= d.y + d.height);
}

async function decide(page: Page, name: string, choice: string) {
  await page.getByRole("complementary", { name: "Comments" }).getByRole("button", { name: new RegExp(`^\\d\\. ${name}`) }).click();
  await page.getByRole("group", { name: `Decision for ${name}` }).getByRole("button", { name: choice }).click();
}

test("the real PDF opens at the flagged result and every result needs a decision before moving on", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const doc = page.getByRole("document", { name: "sti-screen.pdf document" });
  const reportsNav = page.getByRole("navigation", { name: "Reports" });
  const signOff = page.getByRole("button", { name: "Sign off report" });

  await expect(doc.locator("canvas")).toHaveCount(2);
  await expect(page.getByText(/Page \d of 2/)).toBeVisible();
  const flag = doc.getByRole("button", { name: /Highlight 1: Chlamydia/ });
  await expect.poll(() => seenIn(flag, doc)).toBe(true);
  await expect(doc.getByRole("note", { name: "Comment 1" })).toContainText("Lab flag: Abnormal");
  await expect(page.getByText("The lab flagged it Abnormal: result Detected, reference Not detected.", { exact: false })).toBeVisible();

  await expect(page.getByText("5 still need your review.")).toBeVisible();
  await expect(signOff).toBeDisabled();
  await expect(reportsNav.getByRole("button", { name: /Blood tests/ })).toBeDisabled();

  await page.getByRole("button", { name: /5\. Hepatitis B/ }).click();
  await expect.poll(() => seenIn(doc.getByRole("button", { name: /Highlight 5/ }), doc)).toBe(true);

  await decide(page, "Chlamydia", "Acknowledge");
  await decide(page, "Gonorrhoea", "Acknowledge");
  await decide(page, "HIV", "Acknowledge");
  await decide(page, "Syphilis", "Needs follow-up");
  await expect(page.getByText("Review 1 more result to sign off.", { exact: false })).toBeVisible();
  await expect(signOff).toBeDisabled();
  await decide(page, "Hepatitis B", "Acknowledge");
  await expect(page.getByText("All reviewed. Ready to sign off.")).toBeVisible();

  await signOff.click();
  const blood = page.getByRole("document", { name: "blood-panel.pdf document" });
  await expect.poll(() => seenIn(blood.getByRole("button", { name: /Highlight 2: Ferritin/ }), blood)).toBe(true);
  await expect(reportsNav.getByRole("button", { name: /STI screen.*Signed off/ })).toBeVisible();
  await expect(reportsNav.getByRole("button", { name: /Skin biopsy/ })).toBeDisabled();
  expect(errors).toEqual([]);
});
