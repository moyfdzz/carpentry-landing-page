import { expect, test } from "@playwright/test";
import { servicePaths, sampleServicePath } from "./service-paths.js";

test.describe("service pages", () => {
  test("every card of the home page links to the page of its service", async ({
    page,
  }) => {
    await page.goto("/");
    const links = page.locator("#services .service-card h3 a");
    await expect(links).toHaveCount(servicePaths.length);
    expect(
      await links.evaluateAll((all) =>
        all.map((link) => link.getAttribute("href")),
      ),
    ).toEqual(servicePaths);
  });

  test("the name on a card opens the service page", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page
      .locator("#services")
      .getByRole("link", { name: "Muebles a medida", exact: true })
      .click();
    await expect(page).toHaveURL(/\/servicios\/muebles-a-medida$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Muebles a medida" }),
    ).toBeVisible();
  });

  for (const path of servicePaths) {
    test(`${path} shows its service and how to ask for a quote`, async ({
      page,
    }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      const content = page.locator("main article");
      const name = await content.locator("h1").innerText();
      expect(await page.title()).toBe(`${name} en Monterrey`);
      await expect(content.locator("img")).toHaveAttribute("alt", /\S{3,}/);
      await expect(content.locator(".service__summary")).not.toBeEmpty();
      await expect(content.locator(".service__description")).not.toBeEmpty();
      expect(
        await content.locator(".service__includes li").count(),
      ).toBeGreaterThanOrEqual(2);
      await expect(
        content.getByRole("heading", { level: 2, name: "Ideal para" }),
      ).toBeVisible();

      await expect(
        content.getByRole("link", {
          name: `Cotizar ${name.toLowerCase()}`,
          exact: true,
        }),
      ).toHaveAttribute("href", `/contacto?servicio=${path.split("/").at(-1)}`);
      const whatsapp = content.getByRole("link", {
        name: `Cotizar por WhatsApp: ${name.toLowerCase()}`,
        exact: true,
      });
      await expect(whatsapp).toHaveAttribute("target", "_blank");
      await expect(whatsapp).toHaveAttribute("rel", /noopener/);
      const url = new URL((await whatsapp.getAttribute("href")) ?? "");
      expect(url.searchParams.get("text")).toBe(
        `Hola, me interesa cotizar un trabajo de ${name.toLowerCase()}.`,
      );

      const others = await content
        .getByRole("navigation", { name: "Otros servicios" })
        .getByRole("link")
        .evaluateAll((all) => all.map((link) => link.getAttribute("href")));
      expect(others).toEqual(servicePaths.filter((other) => other !== path));
    });
  }

  test("the quote button opens the form with the service picked", async ({
    page,
  }) => {
    await page.goto(sampleServicePath);
    await page
      .getByRole("link", {
        name: "Cotizar restauración de muebles",
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(/\/contacto\?servicio=/);
    await expect(page.getByLabel(/qué servicio/i)).toHaveValue(
      "restauracion-de-muebles",
    );
  });

  test("the way back leads to the services of the home page", async ({
    page,
  }) => {
    await page.goto(sampleServicePath);
    await page.getByRole("link", { name: "Ver todos los servicios" }).click();
    await expect(page).toHaveURL(/\/#services$/);
    await expect(page.locator("#services h2")).toBeInViewport();
  });
});
