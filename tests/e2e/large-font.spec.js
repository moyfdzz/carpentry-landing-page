import { expect, test } from "@playwright/test";

// The default font size of the browser, which people with low vision set larger (16 is the
// usual one). WCAG 1.4.4 asks the page to work with text at 200 %, which is 32.
const FONT_SIZES = [16, 20, 24, 32];
const WIDTHS = [320, 360, 390, 414, 768, 1024, 1280, 1440, 1920];
const pages = ["/", "/contacto"];
// The whole page is checked for sideways scroll up to this font size and from this width. Past
// them (a very large font on a narrow phone) parts of the content still do not fit; that is not
// the header, which is checked everywhere.
const PAGE_FITS = { maxFont: 24, minWidth: 390 };

/**
 * Sets the default font size of the browser, as its settings do: unlike a style on the page,
 * this also moves the breakpoints written in `em`.
 * @param {import("@playwright/test").Page} page The page.
 * @param {number} size The size in px.
 * @returns {Promise<void>}
 */
async function setBrowserFontSize(page, size) {
  const session = await page.context().newCDPSession(page);
  await session.send("Page.setFontSizes", { fontSizes: { standard: size } });
}

/**
 * What is wrong with the header as it is now: parts that overlap or leave the bar or the
 * screen.
 * @param {import("@playwright/test").Page} page The page.
 * @returns {Promise<string[]>} One line per problem; empty when the header holds.
 */
function headerProblems(page) {
  return page.evaluate(() => {
    /** @type {string[]} */
    const problems = [];
    const root = document.documentElement;
    const bar = document.querySelector(".header")?.getBoundingClientRect();
    if (!bar) return ["no header"];
    if (bar.left < -0.5 || bar.right > root.clientWidth + 0.5) {
      problems.push("the bar is wider than the screen");
    }
    const parts = [
      ...document.querySelectorAll(
        ".header .logo, .header .nav__link, .header .header__button, .header [data-menu-open]",
      ),
    ].flatMap((element) => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (!box.width || style.visibility === "hidden") return [];
      // The links of the closed phone menu wait off screen.
      if (element.closest("[data-menu]") && box.left >= root.clientWidth) {
        return [];
      }
      const name =
        element.textContent?.trim() ||
        element.getAttribute("aria-label") ||
        element.className;
      return [{ name, box }];
    });
    // Rounding can leave two boxes that touch a fraction of a pixel over each other.
    const slack = 0.5;
    for (const { name, box } of parts) {
      if (
        box.left < -slack ||
        box.right > root.clientWidth + slack ||
        box.top < bar.top - slack ||
        box.bottom > bar.bottom + slack
      ) {
        problems.push(`"${name}" leaves the bar`);
      }
    }
    parts.forEach((a, index) => {
      for (const b of parts.slice(index + 1)) {
        if (
          a.box.left < b.box.right - slack &&
          b.box.left < a.box.right - slack &&
          a.box.top < b.box.bottom - slack &&
          b.box.top < a.box.bottom - slack
        ) {
          problems.push(`"${a.name}" overlaps "${b.name}"`);
        }
      }
    });
    return problems;
  });
}

/**
 * What is wrong with the open phone menu: a panel or a link that leaves the screen, or links
 * over each other.
 * @param {import("@playwright/test").Page} page The page.
 * @returns {Promise<string[]>} One line per problem; empty when the menu holds.
 */
function menuProblems(page) {
  return page.evaluate(() => {
    /** @type {string[]} */
    const problems = [];
    const width = document.documentElement.clientWidth;
    const panel = document.querySelector("[data-menu]");
    if (!panel) return ["no menu"];
    const panelBox = panel.getBoundingClientRect();
    if (panelBox.left < -0.5 || panelBox.right > width + 0.5) {
      problems.push("the panel leaves the screen");
    }
    const list = panel.querySelector(".nav__links");
    if (list && list.scrollWidth > list.clientWidth) {
      problems.push("the list scrolls sideways");
    }
    const items = [...panel.querySelectorAll("a[href], button")].map(
      (element) => ({
        name: element.textContent?.trim() || element.getAttribute("aria-label"),
        box: element.getBoundingClientRect(),
      }),
    );
    for (const { name, box } of items) {
      if (box.left < panelBox.left - 0.5 || box.right > panelBox.right + 0.5) {
        problems.push(`"${name}" leaves the panel`);
      }
    }
    items.forEach((a, index) => {
      for (const b of items.slice(index + 1)) {
        if (
          a.box.left < b.box.right - 0.5 &&
          b.box.left < a.box.right - 0.5 &&
          a.box.top < b.box.bottom - 0.5 &&
          b.box.top < a.box.bottom - 0.5
        ) {
          problems.push(`"${a.name}" overlaps "${b.name}"`);
        }
      }
    });
    return problems;
  });
}

test.describe("a large browser font", () => {
  // The widths are set here, so one browser project is enough.
  test.skip(({ isMobile }) => isMobile, "covered by the desktop project");

  for (const path of pages) {
    for (const size of FONT_SIZES) {
      test(`${path} keeps its header in one piece at ${size} px`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await setBrowserFontSize(page, size);
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        // The root is 62.5 % of the browser size: the setting reached the page.
        expect(
          await page.evaluate(() =>
            parseFloat(getComputedStyle(document.documentElement).fontSize),
          ),
        ).toBeCloseTo(size * 0.625, 1);

        for (const width of WIDTHS) {
          const at = `${width} px wide`;
          await page.setViewportSize({ width, height: 800 });
          await page.evaluate(() => window.scrollTo(0, 0));
          await expect(page.locator(".header")).not.toHaveClass(/sticky/);
          expect.soft(await headerProblems(page), at).toEqual([]);
          if (size <= PAGE_FITS.maxFont && width >= PAGE_FITS.minWidth) {
            const extra = await page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            );
            expect.soft(extra, `${at}, sideways scroll`).toBeLessThanOrEqual(0);
          }

          // The slim header after scrolling.
          await page.evaluate(() => window.scrollTo(0, 400));
          await expect(page.locator(".header")).toHaveClass(/sticky/);
          expect
            .soft(await headerProblems(page), `${at}, scrolled`)
            .toEqual([]);

          // The phone menu, where the header has its button.
          const opener = page.locator("[data-menu-open]");
          if (await opener.isVisible()) {
            await opener.click();
            await expect(page.locator("[data-menu]")).toBeInViewport();
            expect
              .soft(await menuProblems(page), `${at}, menu open`)
              .toEqual([]);
            await page.keyboard.press("Escape");
            await expect(page.locator("[data-menu]")).toBeHidden();
          } else {
            await expect(
              page.locator(".header .nav__link").first(),
            ).toBeVisible();
          }
        }
      });
    }
  }
});
