import { expect, test } from "@playwright/test";
import { notFoundPath } from "./not-found-path.js";

const TITLE = "No encontramos esta página";

test.describe("an address that does not exist", () => {
  // A wrong page, a folder of pages without an index, a page under it and a missing file.
  for (const path of [
    notFoundPath,
    "/servicios",
    "/servicios/un-servicio-que-no-existe",
    "/_astro/un-archivo-que-no-existe.css",
  ]) {
    test(`${path} answers 404 with the page of the site`, async ({
      request,
    }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(404);
      expect(response.headers()["content-type"]).toContain("text/html");
      expect(await response.text()).toContain(TITLE);
    });
  }

  test("shows the message inside the layout of the site, with no script errors", async ({
    page,
  }) => {
    /** @type {string[]} */
    const problems = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      // The browser itself reports the 404 of the address; anything else is a problem.
      if (message.type() === "error" && !message.text().includes("404")) {
        problems.push(message.text());
      }
    });
    const response = await page.goto(notFoundPath);
    expect(response?.status()).toBe(404);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("footer")).toBeAttached();
    await expect(page).toHaveTitle(/^Página no encontrada \| /);
    expect(problems).toEqual([]);
  });

  test("stays out of search engines", async ({ page, request }) => {
    await page.goto(notFoundPath);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
    // It is served at any wrong address, so it names none as its own.
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('meta[property="og:url"]')).toHaveCount(0);
    const sitemap = await (await request.get("/sitemap-0.xml")).text();
    expect(sitemap).not.toContain("404");
  });

  test("the other pages are still indexed", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  });

  for (const { name, url, landmark } of [
    { name: "Ir al inicio", url: /\/$/, landmark: ".hero" },
    { name: "Ver servicios", url: /\/#services$/, landmark: "#services" },
    { name: "Contacto", url: /\/contacto$/, landmark: "#contact-form" },
  ]) {
    test(`the "${name}" button leads to a real page`, async ({ page }) => {
      await page.goto(notFoundPath);
      await page
        .locator("main")
        .getByRole("link", { name, exact: true })
        .click();
      await expect(page).toHaveURL(url);
      await expect(page.locator(landmark).first()).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(
        TITLE,
      );
    });
  }
});
