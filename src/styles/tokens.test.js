import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio, readColorTokens } from "@utils/contrast.js";

const tokens = readColorTokens(
  readFileSync(join(process.cwd(), "src/styles/tokens.css"), "utf8"),
);

/**
 * Every pair of colors the site puts text (4.5) or interface parts (3) on, with the minimum
 * ratio WCAG 2.2 AA asks for. Large text and UI parts need 3; normal text needs 4.5.
 * @type {Array<[string, string, string, number]>}
 */
const pairs = [
  // Text on the light surfaces
  ["body text", "--color-text", "--color-bg", 4.5],
  ["text on beige (menu pill, bands)", "--color-text", "--color-surface", 4.5],
  ["text on raised surface", "--color-text", "--color-surface-raised", 4.5],
  ["dark text on the active menu pill", "--color-ink", "--color-surface", 4.5],
  ["muted text", "--color-text-muted", "--color-bg", 4.5],
  ["muted text on beige", "--color-text-muted", "--color-surface", 4.5],
  [
    "muted text on raised surface",
    "--color-text-muted",
    "--color-surface-raised",
    4.5,
  ],
  // Brand brown: links, outline buttons, filled buttons
  ["brown text and links", "--color-primary", "--color-bg", 4.5],
  ["brown text on beige", "--color-primary", "--color-surface", 4.5],
  [
    "light text on a brown button",
    "--color-on-primary",
    "--color-primary",
    4.5,
  ],
  [
    "light text on a brown button, hover",
    "--color-on-primary",
    "--color-primary-hover",
    4.5,
  ],
  ["text of the light button", "--color-primary-hover", "--color-bg", 4.5],
  [
    "text of the light button, hover",
    "--color-primary-hover",
    "--color-surface",
    4.5,
  ],
  // Dark surfaces: callout card and footer
  ["text on dark surface", "--color-on-ink", "--color-ink", 4.5],
  ["muted text on dark surface", "--color-on-ink-muted", "--color-ink", 4.5],
  // Errors
  ["error text on its background", "--color-danger", "--color-danger-bg", 4.5],
  ["error text on bg", "--color-danger", "--color-bg", 4.5],
  ["text on error background", "--color-text", "--color-danger-bg", 4.5],
  // Parts of the interface (3:1)
  ["button edge on the page", "--color-primary", "--color-bg", 3],
  ["field borders", "--color-border", "--color-bg", 3],
  [
    "field borders on raised fields",
    "--color-border",
    "--color-surface-raised",
    3,
  ],
  ["borders on beige", "--color-border", "--color-surface", 3],
  ["focus ring on the page", "--color-focus", "--color-bg", 3],
  ["focus ring on beige", "--color-focus", "--color-surface", 3],
  [
    "focus ring on raised surface",
    "--color-focus",
    "--color-surface-raised",
    3,
  ],
  ["focus ring on dark surfaces", "--color-on-ink", "--color-ink", 3],
  ["focus ring on brown surfaces", "--color-on-ink", "--color-primary", 3],
  // The floating WhatsApp button: an icon, so 3:1
  ["icon of the WhatsApp button", "--color-on-whatsapp", "--color-whatsapp", 3],
  [
    "icon of the WhatsApp button, hover",
    "--color-on-whatsapp",
    "--color-whatsapp-hover",
    3,
  ],
  // The social logos of the footer: icons, so 3:1. The white Instagram glyph sits on the
  // orange, magenta and blue of the gradient; the yellow is only the corner behind it.
  ["Facebook logo", "--color-on-facebook", "--color-facebook", 3],
  [
    "Instagram glyph on orange",
    "--color-on-instagram",
    "--color-instagram-warm",
    3,
  ],
  [
    "Instagram glyph on magenta",
    "--color-on-instagram",
    "--color-instagram-mid",
    3,
  ],
  [
    "Instagram glyph on blue",
    "--color-on-instagram",
    "--color-instagram-end",
    3,
  ],
];

describe("design tokens", () => {
  it("defines the walnut palette", () => {
    expect(tokens["--color-bg"]).toBe("#f7f3ec");
    expect(tokens["--color-surface"]).toBe("#efe6d8");
    expect(tokens["--color-text"]).toBe("#2b2118");
    expect(tokens["--color-primary"]).toBe("#5b4230");
    expect(tokens["--color-primary-hover"]).toBe("#3f2d20");
    expect(tokens["--color-border"]).toBe("#8a7a68");
  });

  it("keeps one brand hue: no green or accent color tokens", () => {
    const names = Object.keys(tokens);
    expect(names.filter((name) => /accent|green|sage/.test(name))).toEqual([]);
  });

  it("keeps the WhatsApp green to its own button (owner decision, 2026-11-24)", () => {
    const names = Object.keys(tokens).filter((name) =>
      name.includes("whatsapp"),
    );
    expect(names.sort()).toEqual([
      "--color-on-whatsapp",
      "--color-whatsapp",
      "--color-whatsapp-hover",
    ]);
  });

  it("keeps the social brand colors to the footer logos (owner decision, 2026-11-24)", () => {
    const names = Object.keys(tokens).filter((name) =>
      /facebook|instagram/.test(name),
    );
    expect(names.sort()).toEqual([
      "--color-facebook",
      "--color-instagram-end",
      "--color-instagram-mid",
      "--color-instagram-start",
      "--color-instagram-warm",
      "--color-on-facebook",
      "--color-on-instagram",
    ]);
  });

  it.each(pairs)("%s passes WCAG AA", (_name, foreground, background, min) => {
    const ratio = contrastRatio(tokens[foreground], tokens[background]);
    expect(ratio, `${foreground} on ${background}`).toBeGreaterThanOrEqual(min);
  });
});
