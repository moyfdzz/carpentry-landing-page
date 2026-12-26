import { expect, test } from "@playwright/test";

// The browser picks a file of the `srcset` from what `sizes` says, before it knows the layout. If
// `sizes` says more than the space the image really takes, every visitor downloads a bigger file
// than the screen can show (CLB-46). Both projects run this: one device pixel per CSS pixel on
// the desktop profile, 2.625 on the phone profile.
const WIDTHS = [320, 390, 768, 1024, 1280, 1440, 1920];

// `sizes` is an estimate of the layout (the scrollbar and rounding move it a little), so a file
// this share short of the exact need still counts as filling the image.
const MARGIN = 0.03;

/**
 * Reads, for every image that matches, the width of the file the browser picked, the widths it
 * could pick from and the device pixels the image really needs.
 * @param {import("@playwright/test").Page} page The page, already loaded.
 * @param {string} selector The images to read.
 * @returns {Promise<{ alt: string, picked: number, candidates: number[], needed: number }[]>}
 * One entry per image that is shown.
 */
async function readImages(page, selector) {
  const images = page.locator(selector);
  const result = [];
  for (const image of await images.all()) {
    if (!(await image.isVisible())) continue;
    // The images load lazily: bring each one into view and wait for its file.
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        image.evaluate(
          (/** @type {HTMLImageElement} */ img) =>
            img.complete && img.naturalWidth > 0,
        ),
      )
      .toBe(true);
    result.push(
      await image.evaluate((/** @type {HTMLImageElement} */ img) => {
        const candidates = img.srcset.split(",").map((entry) => {
          const [url, width] = entry.trim().split(/\s+/);
          return {
            url: new URL(url, location.href).href,
            width: parseInt(width, 10),
          };
        });
        const picked = candidates.find(({ url }) => url === img.currentSrc);
        // With `object-fit: cover` the file is scaled until it covers the box, so a box that is
        // taller than the photo's shape needs more pixels than its own width.
        const box = img.getBoundingClientRect();
        const shape = img.naturalWidth / img.naturalHeight;
        const shown = Math.max(box.width, box.height * shape);
        return {
          alt: img.alt,
          picked: picked ? picked.width : 0,
          candidates: candidates
            .map(({ width }) => width)
            .sort((a, b) => a - b),
          needed: shown * devicePixelRatio,
        };
      }),
    );
  }
  return result;
}

/**
 * Fails if an image got a file bigger than the smallest one that fills it, or one too small to
 * be sharp while a bigger one was there.
 * @param {{ alt: string, picked: number, candidates: number[], needed: number }[]} images What
 * `readImages` gave.
 * @param {string} where The screen width, for the failure message.
 */
function expectRightFiles(images, where) {
  expect(images.length, where).toBeGreaterThan(0);
  for (const { alt, picked, candidates, needed } of images) {
    const label = `${where}, "${alt}": needs ${Math.round(needed)} px, got ${picked} of ${candidates.join(", ")}`;
    const largest = candidates[candidates.length - 1];
    // The smallest file that fills the image: anything bigger is wasted download.
    const fits =
      candidates.find((width) => width >= needed * (1 - MARGIN)) ?? largest;
    // Between two files Chrome takes the smaller one while the need is under their geometric
    // mean, so one step down is right there; any lower would look blurry.
    const exact = candidates.find((width) => width >= needed) ?? largest;
    const below = candidates[candidates.indexOf(exact) - 1] ?? exact;
    const sharp =
      needed <= Math.sqrt(below * exact) * (1 + MARGIN) ? below : fits;
    expect(picked, label).toBeLessThanOrEqual(fits);
    expect(picked, label).toBeGreaterThanOrEqual(Math.min(sharp, fits));
  }
}

test.describe("image files match the space they take", () => {
  for (const width of WIDTHS) {
    test(`service cards at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const images = await readImages(page, "#services .service-card img");
      expect(images).toHaveLength(7);
      expectRightFiles(images, `${width} px`);
    });
  }

  // The contact photo is only shown from 1024 px up.
  for (const width of WIDTHS.filter((value) => value >= 1024)) {
    test(`contact photo at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/contacto");
      expectRightFiles(await readImages(page, ".contact__img"), `${width} px`);
    });
  }
});
