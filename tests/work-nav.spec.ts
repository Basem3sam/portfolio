import { expect, test, type Page } from "@playwright/test";
import { PROJECT_INDEX, SHOW_UNIMETRICS } from "../data/site";
import { dictionaryProjects } from "./work-projects";

const openPalette = async (page: Page, query: string) => {
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill(query);
  await page.keyboard.press("Enter");
};
const pressed = (page: Page) => page.locator('.wk-rail [aria-pressed="true"]');
const atTop = (page: Page) =>
  expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 10_000 }).toBeLessThan(5);

test.use({ viewport: { width: 1280, height: 800 } });

for (const base of ["", "/ar"]) {
  const home = base || "/";
  const work = `${base}/work`;

  test.describe(`getting to work (${base || "/en"})`, () => {
    for (const from of [home, work, `${base}/work/trosc`]) {
      test(`navbar, footer and palette all open ${work} from ${from}`, async ({ page }) => {
        const links = [
          () => page.locator(`nav[data-scrolled] a[href="${work}"]:visible`).first().click(),
          () => page.locator(`footer .ft-ex a[href="${work}"]`).click(),
          () => openPalette(page, base ? "أعمال" : "work"),
        ];
        for (const open of links) {
          await page.goto(from);
          await page.waitForLoadState("networkidle");
          await open();
          await expect(page).toHaveURL(new RegExp(`${work}$`));
          await atTop(page);
        }
      });
    }

    test("Work while on Work goes to the top and clears the filter", async ({ page }) => {
      await page.goto(`${work}?type=development`);
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => window.scrollTo({ top: 1500, behavior: "instant" }));
      await page.locator(`nav[data-scrolled] a[href="${work}"]:visible`).first().click();
      await expect(page).toHaveURL(new RegExp(`${work}$`));
      await expect(pressed(page)).toContainText(String(PROJECT_INDEX.length));
      await atTop(page);
    });

    test("a link to a filtered-out project shows it", async ({ page }) => {
      await page.goto(`${work}?type=development#p-trosc`);
      await expect(page.locator("#p-trosc")).toBeInViewport();
      await expect(page).toHaveURL(new RegExp(`${work}#p-trosc$`));
    });

    test("the palette finds a project", async ({ page }) => {
      await page.goto(home);
      await page.waitForLoadState("networkidle");
      await openPalette(page, "trosc");
      await expect(page).toHaveURL(new RegExp(`${work}/trosc$`));
      await openPalette(page, "laravel");
      await expect(page).toHaveURL(new RegExp(`${work}#p-laravel$`));
      await expect(page.locator("#p-laravel")).toBeInViewport();
      // and again from the page itself
      await openPalette(page, "smartsim");
      await expect(page.locator("#p-smartsim")).toBeInViewport();
    });

    test("back to work keeps the filter and the place", async ({ page }) => {
      await page.goto(`${work}?type=production`);
      await page.waitForLoadState("networkidle");
      const link = page.locator(`#p-trosc a[href="${work}/trosc"]`);
      await link.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      const y = await page.evaluate(() => window.scrollY);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${work}/trosc$`));
      await page.locator("a.back").click();
      await expect(page).toHaveURL(/type=production$/);
      await expect
        .poll(() => page.evaluate((from) => Math.abs(window.scrollY - from), y))
        .toBeLessThan(40);
    });

    test("browser back after an index jump returns to the top", async ({ page }) => {
      await page.goto(work);
      await page.waitForLoadState("networkidle");
      await page.locator('.wk-index a[href="#p-laravel"]').click();
      await expect(page.locator("#p-laravel")).toBeInViewport();
      await page.waitForTimeout(1500);
      await page.goBack();
      await atTop(page);
    });
  });
}

test("UniMetrics is public only when its flag is on", async ({ page }) => {
  const response = await page.goto("/work/unimetrics");
  expect(response?.status()).toBe(SHOW_UNIMETRICS ? 200 : 404);
  await page.goto("/work");
  await expect(page.locator("#p-unimetrics")).toHaveCount(SHOW_UNIMETRICS ? 1 : 0);
});

test("changing language keeps the filter and the project", async ({ page }) => {
  await page.goto("/work?type=complete#p-laravel");
  await page.waitForLoadState("networkidle");
  await page.locator('nav[data-scrolled] a[hreflang="ar"]:visible').first().click();
  await expect(page).toHaveURL(/\/ar\/work\?type=complete#p-laravel$/);
  await expect(page.locator("#p-laravel")).toBeInViewport();
});

test("old /#work links and the hero button still land on the home section", async ({ page }) => {
  await page.goto("/#work");
  await expect(page.locator("#work")).toBeInViewport();
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.locator('#hero a[href="#work"]').click();
  await expect(page.locator("#work")).toBeInViewport();
});

test("the palette's project list matches the dictionaries", () => {
  for (const locale of ["en", "ar"] as const) {
    expect(PROJECT_INDEX.map((p) => [p.id, (locale === "ar" && p.nameAr) || p.name])).toEqual(
      dictionaryProjects(locale),
    );
  }
});

test("the palette's language switch keeps the filter too", async ({ page }) => {
  await page.goto("/work?type=complete#p-laravel");
  await page.waitForLoadState("networkidle");
  await openPalette(page, "arabic");
  await expect(page).toHaveURL(/\/ar\/work\?type=complete#p-laravel$/);
});
