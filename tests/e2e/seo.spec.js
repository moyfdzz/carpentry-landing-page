import { expect, test } from "@playwright/test";
import { site } from "../../src/config/site.js";
import { servicePaths } from "./service-paths.js";

// The production address the build writes in canonical links, the sitemap and robots.txt.
const siteUrl = site.url;

const pages = [
  {
    name: "home",
    path: "/",
    types: ["HomeAndConstructionBusiness", "FAQPage"],
  },
  { name: "contact", path: "/contacto", types: ["BreadcrumbList"] },
  {
    name: "privacy",
    path: "/aviso-de-privacidad",
    types: ["BreadcrumbList"],
  },
  ...servicePaths.map((path) => ({
    name: "service",
    path,
    types: ["Service", "BreadcrumbList"],
  })),
];

/**
 * Reads the content of a meta tag of the page.
 * @param {import("@playwright/test").Page} page The page.
 * @param {string} selector CSS selector of the tag.
 * @returns {Promise<string | null>} Its `content` attribute.
 */
function meta(page, selector) {
  return page.locator(selector).getAttribute("content");
}

for (const { name, path, types } of pages) {
  test.describe(`${name} page (${path}) search and sharing data`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(path);
    });

    test("is in Mexican Spanish with a title and a description", async ({
      page,
    }) => {
      await expect(page.locator("html")).toHaveAttribute("lang", "es-MX");
      expect((await page.title()).length).toBeGreaterThan(10);
      expect(await meta(page, 'meta[name="description"]')).toBeTruthy();
      // The page's own title; the brand logos (simple-icons) carry an SVG <title> each.
      await expect(page.locator("head > title")).toHaveCount(1);
      await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    });

    test("has one canonical link to its public address", async ({ page }) => {
      const canonical = page.locator('link[rel="canonical"]');
      await expect(canonical).toHaveCount(1);
      await expect(canonical).toHaveAttribute(
        "href",
        path === "/" ? `${siteUrl}/` : `${siteUrl}${path}`,
      );
    });

    test("has a share card with the 1200 x 630 image", async ({ page }) => {
      expect(await meta(page, 'meta[property="og:title"]')).toBe(
        await page.title(),
      );
      expect(await meta(page, 'meta[property="og:locale"]')).toBe("es_MX");
      expect(await meta(page, 'meta[property="og:image"]')).toBe(
        `${siteUrl}/og-image.jpg`,
      );
      expect(await meta(page, 'meta[property="og:image:width"]')).toBe("1200");
      expect(await meta(page, 'meta[property="og:image:height"]')).toBe("630");
      expect(await meta(page, 'meta[name="twitter:card"]')).toBe(
        "summary_large_image",
      );
    });

    test("has valid structured data of the expected types", async ({
      page,
    }) => {
      const blocks = await page
        .locator('script[type="application/ld+json"]')
        .allTextContents();
      const data = blocks.map((text) => JSON.parse(text));
      expect(data.map((item) => item["@type"])).toEqual(types);
      for (const item of data) {
        expect(item["@context"]).toBe("https://schema.org");
      }
    });
  });
}

test.describe("files for crawlers", () => {
  test("the share image is served", async ({ request }) => {
    const response = await request.get("/og-image.jpg");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/jpeg");
  });

  test("the sitemap lists the public pages and nothing else", async ({
    request,
  }) => {
    const index = await request.get("/sitemap-index.xml");
    expect(index.status()).toBe(200);
    expect(await index.text()).toContain(`${siteUrl}/sitemap-0.xml`);
    const sitemap = await (await request.get("/sitemap-0.xml")).text();
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => match[1],
    );
    // In any order: the sitemap does not promise one.
    expect(urls.sort()).toEqual(
      ["/", "/aviso-de-privacidad", "/contacto", ...servicePaths]
        .map((path) => `${siteUrl}${path}`)
        .sort(),
    );
  });

  test("no two pages share a title or a description", async ({ page }) => {
    /** @type {string[]} */
    const titles = [];
    /** @type {(string | null)[]} */
    const descriptions = [];
    for (const { path } of pages) {
      await page.goto(path);
      titles.push(await page.title());
      descriptions.push(await meta(page, 'meta[name="description"]'));
    }
    expect(new Set(titles).size).toBe(pages.length);
    expect(new Set(descriptions).size).toBe(pages.length);
  });

  test("robots.txt lets search engines in and points to the sitemap", async ({
    request,
  }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    const text = await response.text();
    expect(text).toMatch(/^User-agent: \*\nAllow: \/\n/);
    expect(text).toContain("User-agent: GPTBot\nDisallow: /");
    expect(text).toContain(`Sitemap: ${siteUrl}/sitemap-index.xml`);
  });

  test("security.txt says how to report a problem", async ({ request }) => {
    const response = await request.get("/.well-known/security.txt");
    expect(response.status()).toBe(200);
    const text = await response.text();
    expect(text).toMatch(/^Contact: /m);
    expect(text).toMatch(/^Expires: \d{4}-\d{2}-\d{2}T/m);
  });
});
