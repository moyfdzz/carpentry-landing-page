/**
 * Relative luminance of a `#rrggbb` color, as defined by WCAG 2.2.
 * @param {string} hex Color written as `#rrggbb`.
 * @returns {number} A value from 0 (black) to 1 (white).
 */
function luminance(hex) {
  const [red, green, blue] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((channel) =>
      channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * Contrast ratio between two colors, from 1 (identical) to 21 (black on white).
 * @param {string} first Color written as `#rrggbb`.
 * @param {string} second Color written as `#rrggbb`.
 * @returns {number} The WCAG contrast ratio.
 */
export function contrastRatio(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Reads the color custom properties of a stylesheet and resolves `var(--other)` references.
 * @param {string} css The text of a stylesheet such as `tokens.css`.
 * @returns {Record<string, string>} Token name (with `--`) to `#rrggbb` value.
 */
export function readColorTokens(css) {
  /** @type {Record<string, string>} */
  const raw = {};
  for (const match of css.matchAll(/(--color-[a-z-]+):\s*([^;]+);/g)) {
    raw[match[1]] = match[2].trim();
  }
  /** @type {Record<string, string>} */
  const resolved = {};
  for (const [name, value] of Object.entries(raw)) {
    let current = value;
    const seen = new Set([name]);
    while (current.startsWith("var(")) {
      const target = current.match(/^var\((--[\w-]+)/)?.[1] ?? "";
      if (seen.has(target)) throw new Error(`${name} refers to itself`);
      if (!(target in raw)) throw new Error(`${name} uses unknown ${target}`);
      seen.add(target);
      current = raw[target];
    }
    resolved[name] = current.toLowerCase();
  }
  return resolved;
}
