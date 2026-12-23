import { expect, test } from "@playwright/test";
import { site } from "../../src/config/site.js";

test.describe("icons, favicon and web manifest", () => {
  test("the favicon, the touch icon and the manifest load from the site", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    for (const [selector, type] of [
      ['link[rel="icon"][type="image/svg+xml"]', "image/svg+xml"],
      ['link[rel="icon"][type="image/png"]', "image/png"],
      ['link[rel="apple-touch-icon"]', "image/png"],
    ]) {
      const href = await page.locator(selector).getAttribute("href");
      const response = await request.get(href ?? "");
      expect(response.ok(), `${selector} ${href}`).toBe(true);
      expect(response.headers()["content-type"]).toContain(type);
    }

    const manifestHref = await page
      .locator('link[rel="manifest"]')
      .getAttribute("href");
    const manifest = await (await request.get(manifestHref ?? "")).json();
    expect(manifest.name).toBe("Carpintería Lagos del Bosque");
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons) {
      expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
    }
  });

  test("the icons are inline SVG: no icon font and no request to another site", async ({
    page,
    baseURL,
  }) => {
    /** @type {string[]} */
    const requests = [];
    page.on("request", (req) => requests.push(req.url()));
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    expect(requests.filter((url) => !url.startsWith(baseURL ?? ""))).toEqual(
      [],
    );
    expect(requests.filter((url) => /awesome|fa-|\.ttf/i.test(url))).toEqual(
      [],
    );
    await expect(page.locator("i[class*='fa-']")).toHaveCount(0);
  });

  test("the footer shows the logo of each social profile that is not hidden", async ({
    page,
  }) => {
    await page.goto("/");
    for (const { icon, hidden } of site.socials) {
      const logo = page.locator(`footer .socials__icon--${icon}`);
      if (hidden) {
        await expect(logo).toHaveCount(0);
        continue;
      }
      await logo.scrollIntoViewIfNeeded();
      await expect(logo).toBeVisible();
      const box = await logo.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(24);
    }
  });

  test("the FAQ arrows keep their size inside their padding", async ({
    page,
  }) => {
    await page.goto("/");
    const arrow = page.locator(".accordion__icon").first();
    await arrow.scrollIntoViewIfNeeded();
    const inner = await arrow.evaluate((el) => {
      const style = getComputedStyle(el);
      return (
        el.getBoundingClientRect().width -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight)
      );
    });
    expect(inner).toBeGreaterThanOrEqual(12);
  });
});
