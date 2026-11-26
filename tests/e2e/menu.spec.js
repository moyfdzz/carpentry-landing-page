import { expect, test } from "@playwright/test";

test.describe("phone menu", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  /**
   * The button that opens the menu, the dialog and its close button.
   * @param {import("@playwright/test").Page} page The page.
   * @returns {Record<"opener" | "menu" | "closer", import("@playwright/test").Locator>} The parts.
   */
  const parts = (page) => ({
    opener: page.locator("[data-menu-open]"),
    menu: page.locator("[data-menu]"),
    closer: page.getByRole("button", { name: "Cerrar menú" }),
  });

  test("closed, its links are hidden from the keyboard", async ({ page }) => {
    /** @type {boolean[]} */
    const inMenu = [];
    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press("Tab");
      inMenu.push(
        await page.evaluate(
          () => !!document.activeElement?.closest("header nav"),
        ),
      );
    }
    expect(inMenu).not.toContain(true);
    const { menu } = parts(page);
    await expect(menu).toHaveCount(1);
    await expect(menu).toBeHidden();
  });

  test("opens and closes with the keyboard", async ({ page }) => {
    const { opener, menu, closer } = parts(page);
    await expect(opener).toHaveAccessibleName("Abrir menú");
    await expect(opener).toHaveAttribute("aria-expanded", "false");
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    await expect(opener).toHaveAttribute("aria-expanded", "true");
    await expect(closer).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(menu).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("takes the focus with reduced motion too", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { opener, closer } = parts(page);
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(closer).toBeFocused();
  });

  test("keeps the page behind it still", async ({ page }) => {
    const { opener, menu } = parts(page);
    await opener.click();
    await expect(menu).toBeInViewport();
    // Over the strip left of the panel, then over the panel past the end of its list.
    for (const x of [15, 250]) {
      await page.mouse.move(x, 400);
      await page.mouse.wheel(0, 600);
    }
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // Closed again, the page scrolls as always.
    await page.keyboard.press("Escape");
    // Wait until the panel has slid out from under the pointer.
    await expect(menu).toBeHidden();
    await page.mouse.wheel(0, 600);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
  });

  test("keeps the focus inside while it is open", async ({ page }) => {
    const { opener, closer } = parts(page);
    await opener.click();
    await expect(closer).toBeFocused();
    for (const key of ["Tab", "Shift+Tab"]) {
      for (let step = 0; step < 10; step += 1) {
        await page.keyboard.press(key);
        expect(
          await page.evaluate(
            () => !!document.activeElement?.closest("[data-menu]"),
          ),
          `${key} ${step}`,
        ).toBe(true);
      }
    }
    await expect(page.locator("main")).toHaveAttribute("inert", "");
  });

  test("closes with Escape and gives the focus back", async ({ page }) => {
    const { opener, menu } = parts(page);
    await opener.click();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(page.locator("[inert]")).toHaveCount(0);
  });

  test("closes with a tap outside, without following what is behind", async ({
    page,
  }) => {
    const { opener, menu } = parts(page);
    await opener.click();
    await expect(menu).toBeInViewport();
    // The panel covers the right side; the logo is behind the strip on the left.
    await page.mouse.click(15, 40);
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });

  test("closes on a link to a section and shows it below the header", async ({
    page,
  }) => {
    const { opener, menu } = parts(page);
    await opener.click();
    await menu.getByRole("link", { name: "Nosotros" }).click();
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/#about$/);
    await expect(page.locator("[inert]")).toHaveCount(0);
    const title = page.getByRole("heading", { name: "¿Por qué elegirnos?" });
    await expect(title).toBeInViewport();
    // The next stop is in that section, not back at the menu button.
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(
        () => !!document.activeElement?.closest("#about, #services"),
      ),
    ).toBe(true);
  });

  test("closes when the screen becomes wide", async ({ page }) => {
    const { opener, menu } = parts(page);
    await opener.click();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator("[inert]")).toHaveCount(0);
    await expect(menu).not.toHaveAttribute("role", "dialog");
    await expect(menu.getByRole("link", { name: "Nosotros" })).toBeVisible();
  });
});
