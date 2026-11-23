import { expect, test } from "@playwright/test";

test.describe("keyboard focus", () => {
  test("every stop of the Tab key shows a visible ring", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a phone has no keyboard to tab through the page");
    await page.goto("/");
    const seen = new Set();
    for (let step = 0; step < 14; step += 1) {
      await page.keyboard.press("Tab");
      const ring = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const style = getComputedStyle(el);
        return {
          label: (el.textContent || el.getAttribute("aria-label") || "")
            .trim()
            .slice(0, 30),
          style: style.outlineStyle,
          width: parseFloat(style.outlineWidth),
          visible: el.matches(":focus-visible"),
        };
      });
      if (!ring) continue;
      seen.add(ring.label);
      expect(ring.visible, `${ring.label} is :focus-visible`).toBe(true);
      expect(ring.style, `${ring.label} outline style`).not.toBe("none");
      expect(ring.width, `${ring.label} outline width`).toBeGreaterThanOrEqual(
        2,
      );
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  test("the main calls to action are real links", async ({ page }) => {
    await page.goto("/");
    const services = page.getByRole("link", { name: "Ver servicios" });
    await expect(services).toHaveAttribute("href", "/#services");
    const more = page.getByRole("link", {
      name: "Más información",
      exact: true,
    });
    await expect(more).toHaveAttribute("href", "/contacto");
    expect(await page.locator("[onclick*='location']").count()).toBe(0);
  });

  test("buttons are at least 44 px tall", async ({ page }) => {
    await page.goto("/");
    for (const link of [
      page.getByRole("link", { name: "Ver servicios" }),
      page.getByRole("link", { name: "Más información", exact: true }),
    ]) {
      const box = await link.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe("motion", () => {
  test("transitions are switched off when the device asks for reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const seconds = await page
      .locator(".nav__link")
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(seconds).toBeLessThan(0.001);
  });

  test("transitions run normally otherwise", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const seconds = await page
      .locator(".nav__link")
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(seconds).toBeGreaterThan(0.1);
  });
});
