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
  ["body text", "--color-text", "--color-bg", 4.5],
  ["text on soft surface", "--color-text", "--color-surface", 4.5],
  ["text on raised surface", "--color-text", "--color-surface-raised", 4.5],
  ["muted text", "--color-text-muted", "--color-bg", 4.5],
  ["muted text on soft surface", "--color-text-muted", "--color-surface", 4.5],
  ["primary text and links", "--color-primary", "--color-bg", 4.5],
  ["primary on soft surface", "--color-primary", "--color-surface", 4.5],
  ["light text on primary", "--color-on-primary", "--color-primary", 4.5],
  [
    "light text on primary hover",
    "--color-on-primary",
    "--color-primary-hover",
    4.5,
  ],
  ["button text on a light button", "--color-primary-hover", "--color-bg", 4.5],
  [
    "button text on a light button hover",
    "--color-primary-hover",
    "--color-surface",
    4.5,
  ],
  ["small accent text on bg", "--color-accent-strong", "--color-bg", 4.5],
  [
    "small accent text on soft surface",
    "--color-accent-strong",
    "--color-surface",
    4.5,
  ],
  ["text on dark surface", "--color-on-ink", "--color-ink", 4.5],
  ["muted text on dark surface", "--color-on-ink-muted", "--color-ink", 4.5],
  ["accent text on dark surface", "--color-accent-light", "--color-ink", 4.5],
  [
    "accent text on mobile menu",
    "--color-accent-light",
    "--color-primary-hover",
    4.5,
  ],
  ["light text on mobile menu", "--color-on-ink", "--color-primary-hover", 4.5],
  ["error text on its background", "--color-danger", "--color-danger-bg", 4.5],
  ["error text on bg", "--color-danger", "--color-bg", 4.5],
  ["text on error background", "--color-text", "--color-danger-bg", 4.5],
  ["borders of fields", "--color-border", "--color-bg", 3],
  ["borders on soft surface", "--color-border", "--color-surface", 3],
  ["focus ring on bg", "--color-accent-strong", "--color-bg", 3],
  ["focus ring on soft surface", "--color-accent-strong", "--color-surface", 3],
  ["focus ring on dark surfaces", "--color-accent-light", "--color-ink", 3],
  [
    "focus ring on green surfaces",
    "--color-accent-light",
    "--color-primary",
    3,
  ],
  ["large accent text on bg", "--color-accent", "--color-bg", 3],
];

describe("design tokens", () => {
  it("defines the palette of the plan", () => {
    expect(tokens["--color-bg"]).toBe("#f7f3ec");
    expect(tokens["--color-surface"]).toBe("#efe6d8");
    expect(tokens["--color-text"]).toBe("#2b2118");
    expect(tokens["--color-primary"]).toBe("#3f5a45");
    expect(tokens["--color-primary-hover"]).toBe("#2f4535");
    expect(tokens["--color-accent"]).toBe("#b7793a");
    expect(tokens["--color-border"]).toBe("#8a7a68");
  });

  it.each(pairs)("%s passes WCAG AA", (_name, foreground, background, min) => {
    const ratio = contrastRatio(tokens[foreground], tokens[background]);
    expect(ratio, `${foreground} on ${background}`).toBeGreaterThanOrEqual(min);
  });

  it("keeps the base accent away from small text", () => {
    // 3.27 on bg and 2.92 on the soft surface: fine for decoration and large text only.
    expect(
      contrastRatio(tokens["--color-accent"], tokens["--color-bg"]),
    ).toBeLessThan(4.5);
    expect(
      contrastRatio(tokens["--color-accent"], tokens["--color-surface"]),
    ).toBeLessThan(3);
  });
});
