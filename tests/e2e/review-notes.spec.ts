import { expect, test, type Locator, type Page } from "@playwright/test";

async function line(page: Page, index: number): Promise<Locator> {
  return page.getByRole("document", { name: "blood-panel.pdf document" }).locator(`[data-page-index="1"] [data-line="${index}"][data-line-text]`);
}

async function dragLines(page: Page, first: number, last: number) {
  await (await line(page, first)).scrollIntoViewIfNeeded();
  const a = await (await line(page, first)).boundingBox();
  const b = await (await line(page, last)).boundingBox();
  if (!a || !b) throw new Error("line not rendered");
  await page.mouse.move(a.x + 20, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + 20, b.y + b.height / 2, { steps: 5 });
  await page.mouse.up();
}

async function addNote(page: Page, text: string) {
  await page.getByRole("button", { name: "Add note" }).click();
  const dialog = page.getByRole("dialog", { name: "Add note" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Your note").fill(text);
  await dialog.getByRole("button", { name: "Save note" }).click();
  await expect(dialog).toBeHidden();
}

test("a reviewer can drag over lines and attach their own note", async ({ page }) => {
  await page.goto("/review?report=blood");
  await expect(page.getByRole("document", { name: "blood-panel.pdf document" }).locator("canvas").first()).toBeVisible();

  await dragLines(page, 2, 4);
  await expect(page.getByText(/^Lines 3 to 5 on page 1/)).toBeVisible();

  // The selected band lines up with the dragged lines and is painted.
  const top = await (await line(page, 2)).boundingBox();
  const bottom = await (await line(page, 4)).boundingBox();
  const band = page.locator("[role='document'] .absolute.border-l-\\[3px\\]").last();
  const bandHeight = await band.evaluate((el) => el.getBoundingClientRect().height);
  expect(Math.abs(bandHeight - (bottom!.y + bottom!.height - top!.y))).toBeLessThan(1);

  await addNote(page, "LDL and eGFR both need a repeat before the next review.");
  await expect(page.getByRole("heading", { name: "Your notes on this report" })).toBeVisible();
  await expect(page.getByText("LDL and eGFR both need a repeat before the next review.", { exact: false })).toBeVisible();
  await expect(page.locator("[data-note]")).toHaveCount(1);

  // Notes survive a reload, along with the rest of the review progress.
  await page.reload();
  await expect(page.getByText("LDL and eGFR both need a repeat before the next review.")).toBeVisible();
  await expect(page.locator("[data-note]")).toHaveCount(1);

  await page.getByRole("button", { name: "Remove note on page 1" }).click();
  await expect(page.getByText("LDL and eGFR both need a repeat before the next review.")).toHaveCount(0);
  await expect(page.locator("[data-note]")).toHaveCount(0);
});

test("N opens a note for the line of the result being reviewed", async ({ page }) => {
  await page.goto("/review?report=blood");
  await expect(page.getByRole("document", { name: "blood-panel.pdf document" }).locator("canvas").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ferritin", exact: true })).toBeVisible();

  await page.keyboard.press("n");
  const dialog = page.getByRole("dialog", { name: "Add note" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/^Page \d+, line/)).toBeVisible();
  await dialog.getByLabel("Your note").fill("Patient stopped the iron tablets in October.");
  await dialog.getByRole("button", { name: "Save note" }).click();

  await expect(page.getByText("Patient stopped the iron tablets in October.")).toBeVisible();
  await expect(page.locator("[data-note]")).toHaveCount(1);
});

test("clicking a note in the side panel scrolls the report to its line", async ({ page }) => {
  await page.goto("/review?report=blood");
  const doc = page.getByRole("document", { name: "blood-panel.pdf document" });
  await expect(doc.locator("canvas").first()).toBeVisible();
  const target = doc.locator('[data-page-index="2"] [data-line-text]').nth(8);
  const text = await target.getAttribute("data-line-text");
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  await page.mouse.click(box!.x + 20, box!.y + box!.height / 2);
  await page.getByRole("button", { name: "Add note" }).click();
  await page.getByLabel("Your note").fill("Jump target note");
  await page.getByRole("button", { name: "Save note" }).click();

  // Scroll away, then jump back from the note.
  await doc.evaluate((el) => el.scrollTo({ top: 0 }));
  await expect.poll(() => doc.evaluate((el) => el.scrollTop)).toBe(0);

  await page.getByRole("button", { name: /Page 2, line \d+/ }).click();
  await expect.poll(() => target.evaluate((el) => {
    const d = el.closest('[role="document"]')!;
    const r = el.getBoundingClientRect();
    const box = d.getBoundingClientRect();
    return r.top >= box.top && r.bottom <= box.bottom;
  })).toBe(true);
  await expect(page.getByRole("listitem").filter({ hasText: "Jump target note" })).toHaveClass(/border-primary/);
  expect(text).toBeTruthy();
});

test("a signed off report accepts no new notes", async ({ page }) => {
  await page.goto("/review?report=wound");
  await expect(page.getByRole("document", { name: "wound-culture.pdf document" }).locator("canvas").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Wound swab", exact: true })).toBeVisible();
  await page.keyboard.press("n");
  await page.getByLabel("Your note").fill("Seen by the practice nurse today.");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.locator("[data-note]")).toHaveCount(1);

  for (let i = 3; i > 0; i--) {
    await expect(page.getByText(new RegExp(`· ${i} left$`))).toBeVisible();
    const suggestion = page.getByRole("button", { name: /^Use suggestion/ });
    if (await suggestion.count()) await suggestion.click();
    await page.getByRole("group", { name: /^Decision for/ }).getByRole("button").first().click();
  }
  await page.getByRole("button", { name: /^Sign off report/ }).click();

  // Sign-off moves to the next report, where notes are still allowed.
  await expect(page.getByRole("document", { name: "colon-resection.pdf document" })).toBeVisible();
  await page.getByRole("navigation", { name: "Reports" }).getByRole("button", { name: /Wound culture/ }).click();
  await expect(page.getByRole("button", { name: "Remove note on page 1" })).toHaveCount(0);
  await page.keyboard.press("n");
  await expect(page.getByRole("dialog", { name: "Add note" })).toHaveCount(0);
});
