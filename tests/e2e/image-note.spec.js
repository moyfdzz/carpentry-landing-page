import { expect, test } from "@playwright/test";
import { es } from "../../src/copy/es.js";
import { sampleServicePath } from "./service-paths.js";

// The site's images are AI-made: every page that shows them says they are illustrative (owner
// decision).
// `wide` counts the notes of images that only show from 1024 px up (About, contact).
const pages = [
  { path: "/", notes: 2, wide: 1 },
  { path: sampleServicePath, notes: 1, wide: 0 },
  { path: "/contacto", notes: 0, wide: 1 },
];

test.describe("notice that the images are illustrative", () => {
  for (const { path, notes, wide } of pages) {
    test(`shows next to the images of ${path}`, async ({ page }) => {
      await page.goto(path);
      const isWide = (page.viewportSize()?.width ?? 0) >= 1024;
      const note = page.locator(".image-note");
      await expect(note).toHaveCount(notes + wide);
      const shown = note.filter({ visible: true });
      await expect(shown).toHaveCount(isWide ? notes + wide : notes);
      for (const item of await shown.all()) {
        await item.scrollIntoViewIfNeeded();
        await expect(item).toHaveText(
          new RegExp(`^(${es.images.aiNote}|${es.images.aiNotePlural})$`),
        );
        // Small print, but never below 14 px.
        const size = await item.evaluate((el) =>
          parseFloat(getComputedStyle(el).fontSize),
        );
        expect(size).toBeGreaterThanOrEqual(14);
      }
    });
  }

  test("the privacy notice, which has no images, does not show it", async ({
    page,
  }) => {
    await page.goto("/aviso-de-privacidad");
    await expect(page.locator(".image-note")).toHaveCount(0);
  });
});
