import { expect, test, type Locator, type Page } from "@playwright/test";

async function seenIn(mark: Locator, doc: Locator) {
  const [m, d] = await Promise.all([mark.boundingBox(), doc.boundingBox()]);
  return Boolean(m && d && m.y >= d.y && m.y + m.height <= d.y + d.height);
}

async function decide(page: Page, n: number, name: string, choice: string, note?: string) {
  await page.getByRole("list", { name: "Results" }).getByRole("button", { name: new RegExp(`^Result ${n}: ${name}`) }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  if (note) await page.getByLabel("Your reasoning").fill(note);
  await page.getByRole("group", { name: `Decision for ${name}` }).getByRole("button", { name: choice }).click();
}

test("the real PDF opens at the flagged result and every result needs a decision before moving on", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const doc = page.getByRole("document", { name: "sti-screen.pdf document" });
  const reportsNav = page.getByRole("navigation", { name: "Reports" });
  const signOff = page.getByRole("button", { name: /^Sign off report/ });

  await expect(doc.locator("canvas")).toHaveCount(2);
  await expect(page.getByText(/Page \d of 2/)).toBeVisible();
  const flag = doc.getByRole("button", { name: /Highlight 1: Chlamydia/ });
  await expect.poll(() => seenIn(flag, doc)).toBe(true);
  await expect(doc.getByRole("note", { name: "Comment 1" })).toContainText("Lab flag: Abnormal");
  await expect(page.getByText("The lab flagged it Abnormal: result Detected, reference Not detected.", { exact: false })).toBeVisible();

  await expect(page.getByText("Result 1 of 5 · 5 left")).toBeVisible();
  await expect(signOff).toBeDisabled();
  await expect(reportsNav.getByRole("button", { name: /Blood tests/ })).toBeDisabled();

  await page.getByRole("list", { name: "Results" }).getByRole("button", { name: /^Result 5: Hepatitis B/ }).click();
  await expect.poll(() => seenIn(doc.getByRole("button", { name: /Highlight 5/ }), doc)).toBe(true);

  await page.getByRole("list", { name: "Results" }).getByRole("button", { name: /^Result 1: Chlamydia/ }).click();
  await expect(page.getByRole("group", { name: "Decision for Chlamydia" }).getByRole("button", { name: "Acknowledge" })).toBeDisabled();
  await page.getByRole("button", { name: /^Use suggestion/ }).click();
  await expect(page.getByLabel("Your reasoning")).toHaveValue(/arrange treatment/);
  await page.getByRole("group", { name: "Decision for Chlamydia" }).getByRole("button", { name: "Acknowledge" }).click();
  await expect(page.getByRole("heading", { name: "Gonorrhoea", exact: true })).toBeVisible();

  await decide(page, 2, "Gonorrhoea", "Acknowledge");
  await decide(page, 3, "HIV", "Acknowledge");
  await decide(page, 4, "Syphilis", "Needs follow-up", "Repeat sample in two weeks as the lab advises.");
  await expect(page.getByText(/· 1 left$/)).toBeVisible();
  await expect(signOff).toBeDisabled();
  await decide(page, 5, "Hepatitis B", "Acknowledge");

  await page.getByRole("list", { name: "Results" }).getByRole("button", { name: /^Result 4: Syphilis/ }).click();
  await expect(page.getByLabel("Your reasoning")).toHaveValue("Repeat sample in two weeks as the lab advises.");
  await expect(page.getByText("Last STI screen 14 months ago", { exact: false })).toBeVisible();
  await expect(signOff).toBeEnabled();

  await signOff.click();
  const blood = page.getByRole("document", { name: "blood-panel.pdf document" });
  await expect.poll(() => seenIn(blood.getByRole("button", { name: /Highlight 2: Ferritin/ }), blood)).toBe(true);
  await expect(reportsNav.getByRole("button", { name: /STI screen.*Signed off/ })).toBeVisible();
  await expect(reportsNav.getByRole("button", { name: /Skin biopsy/ })).toBeDisabled();
  expect(errors).toEqual([]);
});
