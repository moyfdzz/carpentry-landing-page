import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { site } from "@config/site.js";
import { readColorTokens } from "@utils/contrast.js";
import { buildManifest, manifestIcons } from "@utils/manifest.js";

const tokens = readColorTokens(
  readFileSync(join(process.cwd(), "src/styles/tokens.css"), "utf8"),
);

describe("web manifest", () => {
  const manifest = buildManifest(site, "Muebles a medida.", tokens);

  it("takes its names from the site config and its colors from the tokens", () => {
    expect(manifest).toMatchObject({
      name: site.name,
      short_name: site.shortName,
      description: "Muebles a medida.",
      lang: "es-MX",
      start_url: "/",
      background_color: tokens["--color-bg"],
      theme_color: tokens["--color-primary"],
    });
  });

  it("keeps the short name short enough for a home screen", () => {
    expect(site.shortName.length).toBeLessThanOrEqual(16);
  });

  it("lists the 192 and 512 px icons Android asks for, and every icon exists", () => {
    const sizes = manifestIcons.map((icon) => icon.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    for (const { src } of manifestIcons) {
      expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
    }
  });
});
