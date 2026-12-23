import { expect, test } from "@playwright/test";
import { notFoundPath } from "./not-found-path.js";
import { sampleServicePath } from "./service-paths.js";

const pages = [
  { name: "home", path: "/" },
  { name: "contact", path: "/contacto" },
  { name: "privacy", path: "/aviso-de-privacidad" },
  { name: "service", path: sampleServicePath },
  { name: "not found", path: notFoundPath },
];

for (const { name, path } of pages) {
  test.describe(`fonts on the ${name} page`, () => {
    test("no request goes to Google Fonts or any other font host", async ({
      page,
    }) => {
      /** @type {string[]} */
      const external = [];
      /** @type {string[]} */
      const fontRequests = [];
      page.on("request", (request) => {
        const url = new URL(request.url());
        const isLocal =
          url.hostname === "localhost" || url.hostname === "127.0.0.1";
        if (!isLocal) external.push(url.hostname);
        // Any font, from any host, must come from the site itself.
        if (request.resourceType() === "font" && !isLocal) {
          fontRequests.push(request.url());
        }
      });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(external.filter((host) => /google|gstatic/.test(host))).toEqual(
        [],
      );
      expect(fontRequests).toEqual([]);
    });

    test("loads Fraunces and Inter from the site itself", async ({ page }) => {
      /** @type {string[]} */
      const fontFiles = [];
      page.on("response", (response) => {
        if (/\.woff2?$/.test(response.url())) fontFiles.push(response.url());
      });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      const loaded = await page.evaluate(() =>
        [...document.fonts]
          .filter((face) => face.status === "loaded")
          .map((face) => face.family.replace(/"/g, "")),
      );
      expect(loaded).toContain("Fraunces Variable");
      expect(loaded).toContain("Inter Variable");
      expect(fontFiles.every((url) => url.includes("/_astro/"))).toBe(true);
    });

    test("headings use Fraunces and text uses Inter", async ({ page }) => {
      await page.goto(path);
      // A real form control: the contact page has a field, the home page a button.
      const control = name === "contact" ? "#contact-form input" : ".btn";
      const families = await page.evaluate((controlSelector) => {
        /**
         * Font family of the first element that matches, or an error if there is none.
         * @param {string} selector CSS selector.
         * @returns {string} The computed font family.
         */
        const familyOf = (selector) => {
          const element = document.querySelector(selector);
          if (!element) throw new Error(`No element matches ${selector}`);
          return getComputedStyle(element).fontFamily;
        };
        return {
          heading: familyOf("h1"),
          body: familyOf("body"),
          field: familyOf(controlSelector),
        };
      }, control);
      expect(families.heading).toContain("Fraunces Variable");
      expect(families.body).toContain("Inter Variable");
      expect(families.field).toContain("Inter Variable");
    });

    test("every weight on the page is inside the range the font file offers (no faux bold)", async ({
      page,
    }) => {
      await page.goto(path);
      const result = await page.evaluate(() => {
        // The variable fonts declare their whole weight range, for example "100 900".
        /** @type {Record<string, [number, number]>} */
        const ranges = {};
        for (const sheet of document.styleSheets) {
          for (const rule of sheet.cssRules) {
            if (rule instanceof CSSFontFaceRule) {
              const family = rule.style
                .getPropertyValue("font-family")
                .replace(/["']/g, "");
              const [min, max = min] = rule.style
                .getPropertyValue("font-weight")
                .split(/\s+/)
                .map(Number);
              ranges[family] = [
                Math.min(ranges[family]?.[0] ?? min, min),
                Math.max(ranges[family]?.[1] ?? max, max),
              ];
            }
          }
        }
        const used = new Set();
        for (const el of document.querySelectorAll("body *")) {
          const style = getComputedStyle(el);
          const family = style.fontFamily.split(",")[0].replace(/["']/g, "");
          if (family in ranges) {
            used.add(`${family}|${style.fontWeight}`);
          }
        }
        return { ranges, used: [...used] };
      });
      expect(Object.keys(result.ranges)).toEqual(
        expect.arrayContaining(["Fraunces Variable", "Inter Variable"]),
      );
      for (const entry of result.used) {
        const [family, weight] = entry.split("|");
        const [min, max] = result.ranges[family];
        expect(Number(weight), entry).toBeGreaterThanOrEqual(min);
        expect(Number(weight), entry).toBeLessThanOrEqual(max);
      }
    });
  });
}

test("the heading font is preloaded, once, before the page needs it", async ({
  page,
}) => {
  /** @type {string[]} */
  const requests = [];
  page.on("request", (request) => {
    if (/fraunces-latin-wght-normal.*\.woff2$/.test(request.url())) {
      requests.push(request.url());
    }
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const preload = page.locator(
    'link[rel="preload"][as="font"][type="font/woff2"][crossorigin]',
  );
  await expect(preload).toHaveCount(1);
  await expect(preload).toHaveAttribute("href", /fraunces-latin-wght-normal/);
  expect(requests).toHaveLength(1);
});
