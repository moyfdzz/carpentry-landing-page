import { readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { services } from "@data/services.js";

const dir = join(process.cwd(), "src/assets/images/ai");
const files = readdirSync(dir);
/**
 * @param {string} file File name inside the images folder.
 * @returns {number} Size in bytes.
 */
const size = (file) => statSync(join(dir, file)).size;
const homeImages = [
  "hero.webp",
  "hero-mobile.webp",
  "about.webp",
  ...services.map((service) => `${service.image}.webp`),
];

describe("AI images", () => {
  it("are WebP files under 200 KB", () => {
    for (const file of files) {
      expect(file).toMatch(/\.webp$/);
      expect(size(file), file).toBeLessThan(200 * 1024);
    }
  });

  it("has a file and a Spanish alt for every service", () => {
    for (const service of services) {
      expect(files, service.image).toContain(`${service.image}.webp`);
      expect(service.alt.length).toBeGreaterThan(10);
    }
  });

  it("has no image that nothing uses", () => {
    const used = new Set([...homeImages, "contacto.webp"]);
    expect(files.filter((file) => !used.has(file))).toEqual([]);
  });

  // Source files, both hero crops included: an upper bound of what a visitor downloads, since
  // the browser takes one hero crop and Astro's resized copies are never bigger than the source.
  it("keeps the source images of the home page under 1 MB in total", () => {
    const total = homeImages.reduce((sum, file) => sum + size(file), 0);
    expect(total).toBeLessThan(1024 * 1024);
  });

  it("has a sharing image under 200 KB", () => {
    const og = join(process.cwd(), "public/og-image.jpg");
    expect(existsSync(og)).toBe(true);
    expect(statSync(og).size).toBeLessThan(200 * 1024);
  });
});
