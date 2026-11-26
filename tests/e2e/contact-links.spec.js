import { expect, test } from "@playwright/test";
import { sampleServicePath } from "./service-paths.js";

const pages = ["/", "/contacto", "/aviso-de-privacidad", sampleServicePath];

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

  test("the phone menu has a link to call; wide screens show no phone in the header", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");
    const phone = page
      .locator("header")
      .getByRole("link", { name: "+52 81 8162 1059" });
    if (isMobile) {
      // On a phone it is inside the menu.
      await page.getByRole("button", { name: "Abrir menú" }).click();
      await expect(phone).toBeVisible();
      await expect(phone).toHaveAttribute("href", "tel:+528181621059");
    } else {
      // The owner asked for no phone next to the header button (2026-11-24).
      for (const width of [1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(phone).toBeHidden();
      }
    }
  });

  test("on a short phone screen every link of the menu can be reached", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the menu is a side panel only on phones");
    await page.setViewportSize({ width: 390, height: 560 });
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir menú" }).click();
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
