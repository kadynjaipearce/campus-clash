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
  await page.goto("/review?report=sti");
  const doc = page.getByRole("document", { name: "sti-screen.pdf document" });
  const reportsNav = page.getByRole("navigation", { name: "Reports" });
  const signOff = page.getByRole("button", { name: /^Sign off report/ });

  await expect(doc.locator("canvas")).toHaveCount(2);
  await expect(page.getByText(/Page \d of 2/)).toBeVisible();
  const flag = doc.getByRole("button", { name: /Highlight 1: Chlamydia/ });
  await expect.poll(() => seenIn(flag, doc)).toBe(true);
  await expect(flag).toHaveAccessibleName(/Lab flag: Abnormal/);
  await expect(page.getByText("The lab flagged it Abnormal: result Detected, reference Not detected.", { exact: false })).toBeVisible();

  await expect(page.getByText("Result 1 of 6 · 6 left")).toBeVisible();
  await expect(signOff).toBeDisabled();
  await expect(page.getByRole("list", { name: "Reports list" }).getByRole("button").first()).toContainText("Wound culture");
  await expect(reportsNav.getByRole("button", { name: /Blood tests/ })).toBeEnabled();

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
  await decide(page, 4, "Syphilis", "Note as Incorrectly Flagged", "Repeat sample in two weeks as the lab advises.");
  await expect(page.getByText(/· 2 left$/)).toBeVisible();
  await expect(signOff).toBeDisabled();
  await decide(page, 5, "Hepatitis B", "Acknowledge");
  await expect(signOff).toBeDisabled();

  // The note says bloods were declined, the report proves serum was received.
  await expect(page.getByRole("heading", { name: "Bloods declined", exact: true })).toBeVisible();
  await expect(page.getByRole("blockquote")).toHaveText("Patient declined bloods.");
  await expect(page.getByText("The lab received urine and serum")).toBeVisible();
  const proof = doc.getByRole("button", { name: /Highlight 6: Note conflict, Bloods declined/ });
  await expect.poll(() => seenIn(proof, doc)).toBe(true);
  await expect(page.getByRole("group", { name: "Decision for Bloods declined" }).getByRole("button", { name: "Correct note" })).toBeDisabled();
  await page.getByRole("button", { name: /^Use suggestion/ }).click();
  await page.getByRole("group", { name: "Decision for Bloods declined" }).getByRole("button", { name: "Correct note" }).click();
  await expect(proof).toHaveAccessibleName(/Decided: corrected/);

  await page.getByRole("list", { name: "Results" }).getByRole("button", { name: /^Result 4: Syphilis/ }).click();
  await expect(page.getByLabel("Your reasoning")).toHaveValue("Repeat sample in two weeks as the lab advises.");
  await expect(page.getByText("Last STI screen 14 months ago", { exact: false })).toBeVisible();
  await expect(signOff).toBeEnabled();

  await signOff.click();
  // Sign-off opens the most urgent report still open.
  const wound = page.getByRole("document", { name: "wound-culture.pdf document" });
  await expect.poll(() => seenIn(wound.getByRole("button", { name: /Highlight 1: Wound swab/ }), wound)).toBe(true);
  await expect(reportsNav.getByRole("button", { name: /STI screen.*Signed off/ })).toBeVisible();

  // Progress is kept across a reload.
  await page.goto("/review?report=sti");
  await expect(reportsNav.getByRole("button", { name: /STI screen.*Signed off/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the reports panel collapses and expands without losing the queue", async ({ page }) => {
  await page.goto("/review?report=sti");
  const nav = page.getByRole("navigation", { name: "Reports" });
  const toggle = nav.getByRole("button", { name: "Collapse reports" });

  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("list", { name: "Reports list" }).getByRole("button", { name: /Blood tests/ })).toBeVisible();

  await toggle.click();
  const expand = nav.getByRole("button", { name: "Expand reports" });
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("list", { name: "Reports list" })).toHaveCount(0);

  await expand.click();
  await expect(nav.getByRole("button", { name: "Collapse reports" })).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("list", { name: "Reports list" }).getByRole("button", { name: /Blood tests/ })).toBeVisible();
});

test("a doctor can review a report from the keyboard", async ({ page }) => {
  await page.goto("/review?report=blood");
  await expect(page.getByRole("document", { name: "blood-panel.pdf document" }).locator("canvas")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Ferritin", exact: true })).toBeVisible();

  await page.keyboard.press("a");
  await expect(page.getByRole("heading", { name: "Ferritin", exact: true })).toBeVisible();
  await page.keyboard.press("u");
  await expect(page.getByLabel("Your reasoning")).toHaveValue(/Ferritin lower than September/);
  await page.keyboard.press("f");
  await expect(page.getByRole("heading", { name: "Haemoglobin", exact: true })).toBeVisible();

  await page.keyboard.press("a");
  await expect(page.getByRole("heading", { name: "HbA1c", exact: true })).toBeVisible();
  await page.keyboard.press("r");
  await page.keyboard.type("Book a diabetes review.");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByRole("heading", { name: "Iron improving", exact: true })).toBeVisible();
  await page.keyboard.press("c");
  await expect(page.getByRole("heading", { name: "Iron improving", exact: true })).toBeVisible();
  await page.keyboard.press("u");
  await page.keyboard.press("c");
  await expect(page.getByRole("button", { name: /^Sign off report/ })).toBeEnabled();
  await page.keyboard.press("s");
  await expect(page.getByRole("navigation", { name: "Reports" }).getByRole("button", { name: /Blood tests.*Signed off/ })).toBeVisible();
});
