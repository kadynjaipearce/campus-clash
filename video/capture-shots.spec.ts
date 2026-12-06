// Captures the app screens used in the pitch film. Run with `pnpm shots` from video/ while nothing else uses port 3000.
import { test } from "@playwright/test";
const out = `${process.cwd()}/video/public/shots`;
test.use({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
test("pitch shots", async ({ page }) => {
  test.setTimeout(120_000);
  // Hide the Next.js dev badge so it never appears in the film.
  await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = "nextjs-portal{display:none!important}"; document.head.append(s); }));
  const shot = async (name: string) => { await page.waitForTimeout(900); await page.screenshot({ path: `${out}/${name}.png` }); };
  await page.goto("/");
  await shot("inbox");
  await page.goto("/review?report=sti");
  await page.locator("canvas").first().waitFor();
  await shot("review-flag");
  await page.getByRole("button", { name: /^Use suggestion/ }).click();
  await page.getByRole("group", { name: "Decision for Chlamydia" }).getByRole("button", { name: "Acknowledge" }).click();
  for (const name of ["Gonorrhoea", "HIV"]) await page.getByRole("group", { name: `Decision for ${name}` }).getByRole("button", { name: "Acknowledge" }).click();
  await page.getByLabel("Your reasoning").fill("Repeat sample in two weeks as the lab advises.");
  await shot("review-note-on-pdf");
  await page.getByRole("group", { name: "Decision for Syphilis" }).getByRole("button", { name: "Incorrect flag" }).click();
  await page.getByRole("group", { name: "Decision for Hepatitis B" }).getByRole("button", { name: "Acknowledge" }).click();
  await shot("review-conflict");
  await page.getByRole("button", { name: /^Use suggestion/ }).click();
  await page.getByRole("group", { name: "Decision for Bloods declined" }).getByRole("button", { name: "Correct note" }).click();
  await shot("review-ready");
});
