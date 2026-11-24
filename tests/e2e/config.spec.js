import { expect, test } from "@playwright/test";

test.describe("business facts from the site config", () => {
  test("the experience is computed from the founding year (1999)", async ({
    page,
  }) => {
    await page.goto("/");
    const years = Math.floor((new Date().getFullYear() - 1999) / 5) * 5;
    await expect(page.locator(".about__reason h2").first()).toHaveText(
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
    for (const network of ["Facebook", "Instagram"]) {
      const link = footer.getByRole("link", {
        name: `${network} de Carpintería Lagos del Bosque`,
      });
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
    await expect(footer).toContainText("De lunes a sábado, de 10:00 a 15:00");
  });

  test("the page title and the logo use the business name", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/^Carpintería Lagos del Bosque \| /);
    await expect(page.locator(".logo")).toContainText(
      "Carpintería Lagos del Bosque",
    );
  });
});
