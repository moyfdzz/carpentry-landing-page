import { expect, test } from "@playwright/test";
import { site } from "../../src/config/site.js";

const WIDTHS = [390, 768, 1024, 1440, 1920];

test.describe("about section", () => {
  // The widths are set here, so one browser project is enough.
  test.skip(({ isMobile }) => isMobile, "covered by the desktop project");

  test("presents a family business and names nobody", async ({ page }) => {
    await page.goto("/");
    const intro = page.locator("#about .about__intro");
    await expect(intro).toContainText("negocio familiar");
    await expect(intro).toContainText(site.city);
    await expect(page.locator("#about .about__reason").first()).toContainText(
      String(site.foundedYear),
    );
    // The owner chose not to be named on the home page; the old count of services is gone.
    await expect(page.locator("main")).not.toContainText(
      site.privacy.responsible,
    );
    await expect(page.locator("#about .about__reason")).toHaveCount(4);
    await expect(page.locator(".about__services-count")).toHaveCount(0);
  });

  test("keeps the side margins of the next section and lines the photo up with the text", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const boxes = await page.evaluate(() => {
        /**
         * The box of the first element that matches.
         * @param {string} selector A CSS selector.
         * @returns {DOMRect | null} Its box, or null when it is not shown.
         */
        const box = (selector) => {
          const element = document.querySelector(selector);
          const rect = element?.getBoundingClientRect();
          return rect && rect.width ? rect : null;
        };
        const sides = (/** @type {DOMRect | null} */ rect) =>
          rect && {
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
          };
        return {
          about: sides(box(".about__container")),
          next: sides(box(".services__container")),
          frame: sides(box(".about__frame")),
          content: sides(box(".about__content")),
          title: sides(box(".about__title")),
        };
      });
      const at = `${width} px`;
      expect(boxes.about, at).not.toBeNull();
      expect(boxes.next, at).not.toBeNull();
      expect(boxes.about?.left, at).toBeCloseTo(boxes.next?.left ?? -1, 0);
      expect(boxes.about?.right, at).toBeCloseTo(boxes.next?.right ?? -1, 0);
      if (width >= 1024) {
        // The photo starts with the title and ends before the text block does.
        expect(boxes.frame, at).not.toBeNull();
        expect(boxes.frame?.top, at).toBeCloseTo(boxes.title?.top ?? -1, 0);
        expect(boxes.frame?.bottom ?? 0, at).toBeLessThanOrEqual(
          (boxes.content?.bottom ?? 0) + 0.5,
        );
        expect(boxes.frame?.right ?? 0, at).toBeLessThan(
          boxes.content?.left ?? 0,
        );
      } else {
        // On a phone the photo is hidden and the text takes the whole width.
        expect(boxes.frame, at).toBeNull();
      }
    }
  });
});
