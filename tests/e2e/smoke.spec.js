import { expect, test } from "@playwright/test";

const pages = [
  { name: "home", path: "/" },
  { name: "contact", path: "/contacto" },
  { name: "privacy", path: "/aviso-de-privacidad" },
];

for (const { name, path } of pages) {
  test.describe(`${name} page (${path})`, () => {
    test("loads without console errors", async ({ page }) => {
      /** @type {string[]} */
      const problems = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("header")).toBeVisible();
      await expect(page.locator("footer")).toBeAttached();
      expect(problems).toEqual([]);
    });

    test("does not scroll sideways", async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });

    test("has a single h1", async ({ page }) => {
      // The home page has four h1 (one per section), fixed in CLB-23.
      test.fail(
        name === "home",
        "Several h1 on the home page, fixed in CLB-23",
      );
      await page.goto(path);
      await expect(page.locator("h1")).toHaveCount(1);
    });
  });
}

test.describe("old URLs", () => {
  test("redirect with a 301", async ({ request }) => {
    for (const [from, to] of [
      ["/index.html", "/"],
      ["/contact.html", "/contacto"],
    ]) {
      const response = await request.get(from, { maxRedirects: 0 });
      expect(response.status(), from).toBe(301);
      expect(new URL(response.headers().location, "http://x").pathname).toBe(
        to,
      );
    }
  });
});
