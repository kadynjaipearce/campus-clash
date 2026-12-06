import { expect, test, type Page } from "@playwright/test";

const reports = [
  { id: "wound", file: "wound-culture.pdf", items: 3 },
  { id: "colon", file: "colon-resection.pdf", items: 4 },
  { id: "skin", file: "skin-biopsy.pdf", items: 3 },
  { id: "sti", file: "sti-screen.pdf", items: 6 },
  { id: "blood", file: "blood-panel.pdf", items: 4 },
  { id: "annual", file: "annual-health-check.pdf", items: 6 },
];

async function decideAllWithSuggestions(page: Page, count: number) {
  for (let i = count; i > 0; i--) {
    // Wait for the panel to move on before reading it.
    await expect(page.getByText(new RegExp(`· ${i} left$`))).toBeVisible();
    const suggestion = page.getByRole("button", { name: /^Use suggestion/ });
    if (await suggestion.count()) await suggestion.click();
    await page.getByRole("group", { name: /^Decision for/ }).getByRole("button").first().click();
  }
}

for (const r of reports) {
  test(`${r.id}: every result and note check is highlighted in the real PDF`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/review?report=${r.id}`);
    const doc = page.getByRole("document", { name: `${r.file} document` });
    await expect(doc.locator("canvas").first()).toBeVisible();
    await expect(doc.getByRole("button", { name: /^Highlight \d+:/ })).toHaveCount(r.items);
    await expect(page.getByRole("list", { name: "Results" }).getByRole("button")).toHaveCount(r.items);
    expect(errors).toEqual([]);
  });
}

test("the key popover explains urgency colours, highlight colours and decision marks", async ({ page }) => {
  await page.goto("/review?report=sti");
  const key = page.locator("#highlight-key");
  const button = page.getByRole("button", { name: "Key" });
  await expect(key).toBeHidden();
  await button.click();
  await expect(key).toBeVisible();
  await expect(key.getByText("Urgency colours")).toBeVisible();
  await expect(key.getByRole("listitem")).toHaveText(["Critical", "High", "Medium", "Low", "Lab flag", "No lab flag", "Conflicts with your note", "Acknowledged", "Incorrectly flagged", "Note corrected", "Your note, hover to read", "Your note on a line"]);
  await expect(key.getByRole("listitem").locator("svg")).toHaveCount(4);
  const buttonBox = await button.boundingBox();
  const keyBox = await key.boundingBox();
  expect(keyBox!.y).toBeGreaterThanOrEqual(buttonBox!.y + buttonBox!.height);
  expect(keyBox!.x + keyBox!.width / 2).toBeCloseTo(buttonBox!.x + buttonBox!.width / 2, 0);
  await page.keyboard.press("Escape");
  await expect(key).toBeHidden();
});

test("zoom steps by 20% within its limits", async ({ page }) => {
  await page.goto("/review?report=blood");
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  const zoomOut = page.getByRole("button", { name: "Zoom out" });
  await expect(page.getByText("80%", { exact: true })).toBeVisible();
  await zoomIn.click();
  await expect(page.getByText("100%", { exact: true })).toBeVisible();
  for (let i = 0; i < 6; i++) await zoomOut.click();
  await expect(page.getByText("60%", { exact: true })).toBeVisible();
});

test("context expands and collapses", async ({ page }) => {
  await page.goto("/review?report=blood");
  const toggle = page.getByRole("button", { name: "Show full context" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(page.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");
});

test("previous and next wrap around the results", async ({ page }) => {
  await page.goto("/review?report=wound");
  await expect(page.getByText(/^Result 1 of 3/)).toBeVisible();
  await page.getByRole("button", { name: "Previous result" }).click();
  await expect(page.getByText(/^Note check 3 of 3|^Result 3 of 3/)).toBeVisible();
  await page.getByRole("button", { name: "Next result" }).click();
  await expect(page.getByText(/^Result 1 of 3/)).toBeVisible();
});

test("a decision can be changed until sign-off, then the report is read only", async ({ page }) => {
  await page.goto("/review?report=skin");
  await page.getByRole("button", { name: /^Use suggestion/ }).click();
  const group = page.getByRole("group", { name: "Decision for Diagnosis" });
  await group.getByRole("button", { name: "Acknowledge" }).click();

  const results = page.getByRole("list", { name: "Results" });
  await results.getByRole("button", { name: /^Result 1: Diagnosis/ }).click();
  await expect(group.getByRole("button", { name: "Acknowledge" })).toHaveAttribute("aria-pressed", "true");
  await group.getByRole("button", { name: "Incorrect flag" }).click();
  await results.getByRole("button", { name: /^Result 1: Diagnosis/ }).click();
  await expect(group.getByRole("button", { name: "Incorrect flag" })).toHaveAttribute("aria-pressed", "true");
  await expect(group.getByRole("button", { name: "Acknowledge" })).toHaveAttribute("aria-pressed", "false");
  // The filled primary colour follows the choice, not the default action.
  await expect(group.getByRole("button", { name: "Incorrect flag" })).toHaveCSS("background-color", "rgb(185, 28, 28)");
  await expect(group.getByRole("button", { name: "Acknowledge" })).not.toHaveCSS("background-color", "rgb(185, 28, 28)");

  await results.getByRole("button", { name: /^Note check 2/ }).click();
  await decideAllWithSuggestions(page, 2);
  await page.getByRole("button", { name: /^Sign off report/ }).click();
  await page.getByRole("navigation", { name: "Reports" }).getByRole("button", { name: /Skin biopsy/ }).click();

  await expect(page.getByRole("button", { name: /^Signed off/ })).toBeDisabled();
  await expect(page.getByRole("group", { name: /^Decision for/ })).toHaveCount(0);
  await expect(page.getByLabel(/reasoning|What is right/)).toHaveCount(0);
  await expect(page.getByText("Noted as incorrectly flagged", { exact: true })).toBeVisible();
});

test("the suggestion box shows the whole generated suggestion", async ({ page }) => {
  await page.goto("/review?report=sti");
  const box = page.getByRole("button", { name: /^Use suggestion/ });
  const shown = box.locator("span").first();
  await expect(shown).toContainText("Positive chlamydia on a routine screen. Contact the patient to arrange treatment and partner notification.");
  // Three lines fit in the box, and nothing of the text is cut out of the layout.
  await expect(shown).toHaveCSS("-webkit-line-clamp", "3");
  const [lineHeight, height] = await Promise.all([shown.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight)), shown.evaluate((el) => el.clientHeight)]);
  expect(height).toBeLessThanOrEqual(lineHeight * 3 + 1);
});

test("a note can stand with a reason instead of being corrected", async ({ page }) => {
  await page.goto("/review?report=blood");
  await page.getByRole("list", { name: "Results" }).getByRole("button", { name: /^Note check 4: Iron improving/ }).click();
  const decision = page.getByRole("group", { name: "Decision for Iron improving" });
  const stands = decision.getByRole("button", { name: "Note stands" });
  await expect(stands).toBeDisabled();
  // A disabled primary action is not shown filled, so it does not look clickable.
  await expect(decision.getByRole("button", { name: "Correct note" })).not.toHaveCSS("background-color", "rgb(185, 28, 28)");
  await page.getByLabel("What is right, and why").fill("Checked with the patient, iron was stopped in October.");
  await stands.click();
  await expect(page.getByRole("document", { name: "blood-panel.pdf document" }).getByRole("button", { name: /Highlight 4:.*Decided: acknowledged/ })).toBeAttached();
});

test("signing off updates the inbox, the patients page and where review starts", async ({ page }) => {
  await page.goto("/review?report=wound");
  await decideAllWithSuggestions(page, 3);
  await page.getByRole("button", { name: /^Sign off report/ }).click();
  await expect(page.getByRole("document", { name: "colon-resection.pdf document" })).toBeVisible();

  await page.goto("/");
  const table = page.getByRole("table", { name: "Incoming reports" });
  await expect(table.getByRole("row", { name: /Wound culture.*Signed off/ })).toBeVisible();
  // A done report no longer shows an urgency level.
  await expect(table.getByRole("row", { name: /Wound culture/ })).toContainText("Done");
  await expect(page.getByText("6 reports received · 5 to review", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start review" })).toHaveAttribute("href", "/review?report=colon");

  await page.goto("/patients");
  await expect(page.getByText("Ruth Adeyemi")).toHaveCount(0);
  await page.getByRole("button", { name: "All patients" }).click();
  await expect(page.getByRole("row", { name: /Ruth Adeyemi.*Up to date/ })).toBeVisible();
});

test("at 1280x720 the context toggle is in view and the note line shows the conflicting claim", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/review?report=blood");
  await expect(page.getByRole("button", { name: "Show full context" })).toBeInViewport();
  await expect(page.getByText(/^Your note: Iron deficiency improving/)).toBeVisible();
  await page.getByRole("button", { name: "Show full context" }).click();
  await expect(page.getByText(/^Your note: Tired for three months\./)).toBeVisible();
});

test("written reasoning shows on the document beside its highlight", async ({ page }) => {
  await page.goto("/review?report=sti");
  const doc = page.getByRole("document", { name: "sti-screen.pdf document" });
  await expect(doc.locator("canvas").first()).toBeVisible();
  await expect(doc.getByLabel(/^Note on highlight/)).toHaveCount(0);

  // The note being written opens on the page, just under its highlight.
  await page.getByLabel("Your reasoning").fill("Call the patient today");
  const card = doc.getByRole("note", { name: "Note on highlight 1: Call the patient today" });
  await expect(card).toHaveText("Call the patient today");
  const [n, h, pg] = await Promise.all([card.boundingBox(), doc.getByRole("button", { name: /^Highlight 1:/ }).boundingBox(), doc.locator("[data-page]").first().boundingBox()]);
  expect(n && h && pg && n.x >= pg.x && n.x + n.width <= pg.x + pg.width && n.y >= h.y + h.height).toBe(true);

  // Once you move on it folds to an icon, so it does not cover the next rows.
  await page.getByRole("group", { name: "Decision for Chlamydia" }).getByRole("button", { name: "Acknowledge" }).click();
  await expect(card).toHaveCount(0);
  const pin = doc.getByRole("button", { name: "Note on highlight 1: Call the patient today" });
  await expect(pin).toHaveAttribute("title", "Call the patient today");
  await pin.click();
  await expect(page.getByRole("heading", { name: "Chlamydia", exact: true })).toBeVisible();
  await expect(card).toBeVisible();
});
