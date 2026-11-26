import { expect, test } from "@playwright/test";

test.describe("services catalog", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  test("every service has a WhatsApp quote link whose message names the service", async ({
    page,
  }) => {
    const cards = page.locator("#services .service-card");
    for (const card of await cards.all()) {
      const name = (await card.locator("h2").innerText()).toLowerCase();
      const link = card.getByRole("link", {
        name: `Cotizar por WhatsApp: ${name}`,
        exact: true,
      });
      await expect(link).toHaveText("Cotizar por WhatsApp");
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
      const url = new URL((await link.getAttribute("href")) ?? "");
      expect(url.origin + url.pathname).toBe("https://wa.me/528181621059");
      expect(url.searchParams.get("text")).toBe(
        `Hola, me interesa cotizar un trabajo de ${name}.`,
      );
    }
  });

  test("every service shows its name, summary, what it includes and a quote link", async ({
    page,
  }) => {
    const cards = page.locator("#services .service-card");
    await expect(cards).toHaveCount(7);
    for (const card of await cards.all()) {
      await expect(card.locator("h2")).not.toBeEmpty();
      await expect(card.locator(".service-card__summary")).not.toBeEmpty();
      expect(
        await card.locator(".service-card__includes li").count(),
      ).toBeGreaterThanOrEqual(2);
      await expect(card.locator("img")).toHaveAttribute("alt", /\S{3,}/);
      const name = await card.locator("h2").innerText();
      const link = card.getByRole("link", {
        name: `Cotizar ${name.toLowerCase()}`,
      });
      // The contact form picks the service from the address (CLB-15).
      await expect(link).toHaveAttribute(
        "href",
        /^\/contacto\?servicio=[a-z-]+$/,
      );
    }
  });

  test("the about section counts the services of the catalog", async ({
    page,
  }) => {
    await expect(page.locator(".about__services-diversity h5")).toHaveText("7");
  });

  test("the arrows are real buttons that move the list one card at a time", async ({
    page,
  }) => {
    const track = page.locator("[data-carousel-track]");
    const prev = page.getByRole("button", { name: "Servicio anterior" });
    const next = page.getByRole("button", { name: "Servicio siguiente" });
    await track.scrollIntoViewIfNeeded();

    await expect(prev).toHaveAttribute("aria-disabled", "true");
    await expect(next).toHaveAttribute("aria-disabled", "false");
    await next.click();
    await expect
      .poll(() => track.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);
    await expect(prev).toHaveAttribute("aria-disabled", "false");

    await prev.click();
    await expect
      .poll(() => track.evaluate((element) => element.scrollLeft))
      .toBeLessThanOrEqual(1);
  });

  test("the keyboard keeps its focus on the forward arrow at the end of the list", async ({
    page,
  }) => {
    const track = page.locator("[data-carousel-track]");
    const next = page.getByRole("button", { name: "Servicio siguiente" });
    await next.focus();
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(150);
    }
    await expect(next).toHaveAttribute("aria-disabled", "true");
    await expect(next).toBeFocused();
    const atEnd = await track.evaluate(
      (element) =>
        element.scrollLeft >= element.scrollWidth - element.clientWidth - 1,
    );
    expect(atEnd).toBe(true);
  });

  test("tabbing to a card off screen scrolls it into view", async ({
    page,
  }) => {
    const track = page.locator("[data-carousel-track]");
    const last = page.locator("#services .service-card").last();
    await last.getByRole("link").first().focus();
    await expect
      .poll(() => track.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);
    await expect(last).toBeInViewport();
  });

  test("no Swiper markup or script is left", async ({ page }) => {
    await expect(page.locator(".swiper, .swiper-slide")).toHaveCount(0);
    const swiper = await page.evaluate(() => "Swiper" in window);
    expect(swiper).toBe(false);
  });
});
