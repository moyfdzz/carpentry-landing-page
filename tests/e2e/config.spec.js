import { expect, test } from "@playwright/test";
import { site } from "../../src/config/site.js";

test.describe("business facts from the site config", () => {
  test("the experience is computed from the founding year (1999)", async ({
    page,
  }) => {
    await page.goto("/");
    const years = Math.floor((new Date().getFullYear() - 1999) / 5) * 5;
    await expect(page.locator(".about__reason h3").first()).toHaveText(
      `${years}+ años de oficio`,
    );
    await expect(page.locator(".hero__description")).toContainText(
      `Más de ${years} años`,
    );
  });

  test("the footer year is the current year, not a hard-coded one", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator(".copyright")).toContainText(
      `© ${new Date().getFullYear()} Carpintería Lagos del Bosque`,
    );
  });

  test("the footer shows the contact facts, links to call and chat, and safe social links", async ({
    page,
  }) => {
    await page.goto("/contacto");
    const footer = page.locator("footer");
    await expect(footer).toContainText("+52 81 8162 1059");
    await expect(footer).toContainText("Monterrey");
    // A profile marked `hidden` in the site config has no link.
    for (const { label, hidden } of site.socials) {
      const link = footer.getByRole("link", {
        name: `${label} de Carpintería Lagos del Bosque`,
      });
      if (hidden) {
        await expect(link).toHaveCount(0);
        continue;
      }
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
    }
    await expect(footer.locator(".footer__link a[target=_blank]")).toHaveCount(
      3,
    );
    await expect(
      footer.getByRole("link", { name: "+52 81 8162 1059" }),
    ).toHaveAttribute("href", "tel:+528181621059");
    await expect(
      footer.getByRole("link", { name: "WhatsApp" }),
    ).toHaveAttribute("href", "https://wa.me/528181621059");
    await expect(footer).toContainText("De lunes a sábado, de 10:00 a 16:00");
  });

  test("the page title and the logo use the business name", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/^Carpintería Lagos del Bosque \| /);
    for (const area of ["header", "footer"]) {
      const logo = page.locator(area).getByRole("link", {
        name: "Carpintería Lagos del Bosque",
        exact: true,
      });
      await expect(logo).toHaveAttribute("href", "/");
      await logo.scrollIntoViewIfNeeded();
      // The logo image loaded (an SVG that failed has no natural width). The footer one loads
      // lazily, so this waits for it.
      await expect
        .poll(() =>
          logo
            .locator("img")
            .evaluate(
              (img) => /** @type {HTMLImageElement} */ (img).naturalWidth,
            ),
        )
        .toBeGreaterThan(0);
    }
  });

  test("the header fits in one row with the whole logo, at every width", async ({
    page,
  }) => {
    for (const width of [390, 768, 1024, 1150, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const logo = page.locator(".header .logo img");
      const box = await logo.boundingBox();
      // 44 px tall, like a tap target; the old text logo wrapped to three lines at 1024 px.
      expect(box?.height, `${width} px`).toBeLessThanOrEqual(48);
      const header = page.locator(".header__container");
      expect((await header.boundingBox())?.height).toBeLessThanOrEqual(90);
      // The logo cannot shrink, so a crowded row would spill sideways instead of wrapping.
      const spills = await header.evaluate(
        (row) => row.scrollWidth > row.clientWidth,
      );
      expect(spills, `${width} px`).toBe(false);
      // The whole logo is on screen: none of it is cut off by the menu.
      expect((box?.x ?? -1) >= 0 && (box?.width ?? 0) > 100).toBe(true);
    }
  });
});
