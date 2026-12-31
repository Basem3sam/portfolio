import { expect, test } from "@playwright/test";
import { PROJECT_INDEX } from "../data/site";
import { dictionaryProjects } from "./work-projects";

/** Work section (redesign phase 5). Needs a running app. */

// Home shows the case studies large and the next two projects as cards. It only
// names the rest, above the "See more" button.
const caseStudies = new Set(PROJECT_INDEX.filter((p) => p.caseStudy).map((p) => p.id));
const others = dictionaryProjects("en")
  .filter(([id]) => !caseStudies.has(id))
  .map(([, name]) => name);

test("TROSC is featured; two more projects are cards and the rest are named", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator("#work article");
  await expect(cards.filter({ hasText: "trosc-backend" }).first()).toBeVisible();
  const featured = cards.filter({ hasText: "trosc-backend" }).first();
  for (const fact of ["100+", "12", "17", "200+"]) {
    // WorkStat resets each figure to 0 after hydration and counts up once it is
    // mostly on screen, so bring the card's facts into view before reading them.
    await featured.locator(".fact").first().scrollIntoViewIfNeeded();
    await expect(featured.locator("dd", { hasText: fact }).first()).toBeVisible({
      timeout: 15_000,
    });
  }
  await expect(page.locator("#work .cards h3")).toContainText(others.slice(0, 2));
  await expect(page.locator("#work .work-next-names li")).toHaveText(others.slice(2));
});

test("only the production project carries the status colour", async ({ page }) => {
  await page.goto("/");
  const trosc = page.locator("#work article").filter({ hasText: "trosc-backend" }).first();
  await expect(trosc.locator("span.text-status")).toContainText("production");
  const cards = page.locator("#work .cards article");
  await expect(cards).toHaveCount(2);
  await expect(cards.locator("span.text-status")).toHaveCount(0);
});

test("spotlight follows the pointer, including while the page scrolls under it", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "pointer emulation is only asserted in Chromium");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const card = page.locator("#work article").filter({ hasText: "trosc-backend" }).first();
  await card.scrollIntoViewIfNeeded();
  const mx = () => card.evaluate((el) => (el as HTMLElement).style.getPropertyValue("--mx"));
  // Re-send the move from the card's current position each attempt: the card
  // can still be settling (scroll story) and a single move may land elsewhere.
  await expect
    .poll(
      async () => {
        const box = (await card.boundingBox())!;
        // scrollIntoViewIfNeeded can leave a tall card's top edge above the
        // viewport or under the navbar, and the mouse cannot reach a point
        // outside the viewport. Aim at a point of the card that is on screen.
        const y = Math.min(Math.max(box.y + 40, 110), box.y + box.height - 20, 780);
        await page.mouse.move(box.x + 100, y);
        await page.mouse.move(box.x + 120, y);
        return mx();
      },
      { timeout: 15_000 },
    )
    .toBe("120px");

  const myBefore = await card.evaluate((el) => (el as HTMLElement).style.getPropertyValue("--my"));
  await page.mouse.wheel(0, 30);
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLElement).style.getPropertyValue("--my")))
    .not.toBe(myBefore);
});

test("reduced motion removes the glow and edge bar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const display = await page
    .locator("#work article")
    .first()
    .evaluate((el) => getComputedStyle(el, "::before").display);
  expect(display).toBe("none");
});

test("Arabic work section shows translated provenance and stats", async ({ page }) => {
  await page.goto("/ar");
  await expect(page.locator("#work")).toContainText("عمل حر");
  await expect(page.locator("#work")).toContainText("نقطة نهاية");
});
