import { expect, test } from "@playwright/test";

const pages = ["/", "/contacto"];

test.describe("WhatsApp button and contact links", () => {
  for (const path of pages) {
    test(`${path} has a floating WhatsApp button with a first message`, async ({
      page,
    }) => {
      await page.goto(path);
      const button = page.getByRole("link", {
        name: "Escríbenos por WhatsApp",
        exact: true,
      });
      // The callout has a link with the same name: the floating one is the fixed one.
      const floating = button.and(page.locator(".whatsapp-button"));
      await expect(floating).toBeVisible();
      await expect(floating).toHaveCSS("position", "fixed");
      await expect(floating).toHaveAttribute("target", "_blank");
      await expect(floating).toHaveAttribute("rel", /noopener/);
      const url = new URL((await floating.getAttribute("href")) ?? "");
      expect(url.origin + url.pathname).toBe("https://wa.me/528181621059");
      expect(url.searchParams.get("text")).toMatch(/\S{3,}/);

      // A tap target of at least 44 px that stays on screen after scrolling to the end.
      const box = await floating.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(floating).toBeInViewport();
      const sideways = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(sideways).toBe(false);
    });
  }

  test("the header has a link to call", async ({ page, isMobile }) => {
    await page.goto("/");
    if (isMobile) {
      // On a phone it is inside the menu.
      await page.locator(".show-menu").click();
      const link = page.locator(".nav__links").getByRole("link", {
        name: "+52 81 8162 1059",
      });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", "tel:+528181621059");
    } else {
      // From 1440 px the phone sits next to the header button; narrower, there is no room.
      const link = page.locator(".header__actions").getByRole("link", {
        name: "+52 81 8162 1059",
      });
      await expect(link).toBeHidden();
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", "tel:+528181621059");
    }
  });

  test("on a short phone screen every link of the menu can be reached", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the menu is a side panel only on phones");
    await page.setViewportSize({ width: 390, height: 560 });
    await page.goto("/");
    await page.locator(".show-menu").click();
    const menu = page.locator(".nav__links");
    const first = menu.getByRole("link", { name: "Inicio" });
    await expect(first).toBeInViewport();
    const phone = menu.getByRole("link", { name: "+52 81 8162 1059" });
    await phone.scrollIntoViewIfNeeded();
    await expect(phone).toBeInViewport();
  });

  test("both WhatsApp links with the same name open the same chat", async ({
    page,
  }) => {
    await page.goto("/");
    const links = page.getByRole("link", {
      name: "Escríbenos por WhatsApp",
      exact: true,
    });
    await expect(links).toHaveCount(2);
    const hrefs = await links.evaluateAll((all) =>
      all.map((link) => link.getAttribute("href")),
    );
    expect(hrefs[0]).toBe(hrefs[1]);
  });

  test("there is no email link until the site has an email", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  });
});
