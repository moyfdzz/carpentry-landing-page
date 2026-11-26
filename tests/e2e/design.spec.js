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
    const quote = page.locator(".hero").getByRole("link", {
      name: "Cotizar mi proyecto",
      exact: true,
    });
    await expect(quote).toHaveAttribute("href", "/contacto");
    expect(await page.locator("[onclick*='location']").count()).toBe(0);
  });

  test("buttons are at least 44 px tall", async ({ page }) => {
    await page.goto("/");
    for (const link of [
      page.getByRole("link", { name: "Ver servicios" }),
      page
        .locator(".hero")
        .getByRole("link", { name: "Cotizar mi proyecto", exact: true }),
    ]) {
      const box = await link.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe("footer", () => {
  test("the logo is centered over the contact details", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the widths are set here, so one project is enough");
    for (const width of [320, 390, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      // The logo loads lazily: until it does, it has no size and would pass.
      const drawn = await page
        .locator(".footer__logo img")
        .evaluate(async (/** @type {HTMLImageElement} */ image) => {
          image.loading = "eager";
          await image.decode();
          return image.getBoundingClientRect().width;
        });
      expect(drawn, `${width} px`).toBeGreaterThan(100);
      const offset = await page
        .locator(".footer__contacts")
        .evaluate((column) => {
          /**
           * Horizontal middle of an element.
           * @param {Element | null} element The element.
           * @returns {number} Distance from the left of the screen.
           */
          const middle = (element) => {
            const box = element?.getBoundingClientRect();
            return box ? box.left + box.width / 2 : Number.NaN;
          };
          return (
            middle(column.querySelector(".footer__logo img")) - middle(column)
          );
        });
      expect(Math.abs(offset), `${width} px`).toBeLessThanOrEqual(1);
    }
  });
});

test.describe("menu", () => {
  test("highlights the link of the page you are on", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the menu is behind a button on a phone");
    await page.goto("/");
    await expect(page.locator("#home-link")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.locator("#contact-link")).not.toHaveClass(
      /nav__link--active/,
    );

    await page.goto("/contacto");
    await expect(page.locator("#contact-link")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.locator("#contact-link")).toHaveClass(
      /nav__link--active/,
    );
    await expect(page.locator("#home-link")).not.toHaveClass(
      /nav__link--active/,
    );
  });

  test("the highlighted link has a soft pill behind it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the menu is behind a button on a phone");
    await page.goto("/");
    const background = await page
      .locator("#home-link")
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(background).not.toBe("rgba(0, 0, 0, 0)");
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

  for (const path of ["/", "/contacto"]) {
    test(`${path} shows its content at once, with no scroll animation`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      // Nothing waits, see-through, for the visitor to scroll to it.
      const faded = await page.evaluate(() =>
        [...document.querySelectorAll("main *")]
          .filter((el) => Number(getComputedStyle(el).opacity) === 0)
          .map((el) => el.className),
      );
      expect(faded).toEqual([]);
    });
  }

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
