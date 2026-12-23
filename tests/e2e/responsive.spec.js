import { expect, test } from "@playwright/test";
import { notFoundPath } from "./not-found-path.js";
import { servicePaths } from "./service-paths.js";

// Phones from the narrowest still in use to large desktop screens.
const WIDTHS = [320, 360, 390, 414, 768, 1024, 1280, 1440, 1920];
const pages = [
  "/",
  "/contacto",
  "/aviso-de-privacidad",
  ...servicePaths,
  notFoundPath,
];

test.describe("nine screen widths", () => {
  // The widths are set here, so one browser project is enough.
  test.skip(({ isMobile }) => isMobile, "covered by the desktop project");

  for (const path of pages) {
    test(`${path} never scrolls sideways`, async ({ page }) => {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const extra = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(extra, `${width} px`).toBeLessThanOrEqual(0);
      }
    });

    test(`${path} has tap targets of at least 44 px`, async ({ page }) => {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const small = await page.evaluate(() => {
          const targets = document.querySelectorAll(
            "a[href], button, input, select, textarea, summary",
          );
          return [...targets].flatMap((element) => {
            const style = getComputedStyle(element);
            const box = element.getBoundingClientRect();
            if (!box.width || style.visibility === "hidden") return [];
            // The spam trap is not for people.
            if (element.closest(".cf__trap")) return [];
            // A link inside a sentence keeps the height of its line (WCAG 2.5.8).
            if (style.display === "inline" && element.closest("p, li")) {
              return [];
            }
            // Layout rounding can leave a 44 px box a fraction short.
            if (box.width >= 43.5 && box.height >= 43.5) return [];
            const name =
              element.textContent?.trim() ||
              element.getAttribute("aria-label") ||
              element.tagName;
            return [
              `${name.slice(0, 30)}: ${Math.round(box.width)}x${Math.round(box.height)}`,
            ];
          });
        });
        expect(small, `${width} px`).toEqual([]);
      }
    });
  }

  // One test per section: nine widths each already take a good part of the time a test has.
  for (const id of ["about", "services", "process", "FAQ"]) {
    test(`#${id} reached by its link starts below the header`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto("/contacto");
        await page.goto(`/#${id}`);
        await page.waitForLoadState("networkidle");
        const title = page.locator(`#${id} h2`).first();
        await expect(title).toBeInViewport();
        await expect
          .poll(
            () =>
              title.evaluate(
                (element) =>
                  element.getBoundingClientRect().top -
                  (document.querySelector("header")?.getBoundingClientRect()
                    .bottom ?? 0),
              ),
            { message: `#${id} at ${width} px` },
          )
          .toBeGreaterThanOrEqual(0);
      }
    });
  }
});
