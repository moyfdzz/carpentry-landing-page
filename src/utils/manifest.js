/**
 * The icons of the web manifest, made from the logo symbol by docs/brand/build_favicons.mjs
 * and served from `public/`.
 */
export const manifestIcons = [
  { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
  { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
  { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
];

/**
 * Builds the web manifest: what a phone shows when the site is added to its home screen.
 * @param {{ name: string, shortName: string }} business Names from the site config.
 * @param {string} description What the site is, in one sentence.
 * @param {Record<string, string>} colors Color tokens, as `readColorTokens` returns them.
 * @returns {Record<string, unknown>} The manifest, ready for `JSON.stringify`.
 */
export function buildManifest(business, description, colors) {
  return {
    name: business.name,
    short_name: business.shortName,
    description,
    lang: "es-MX",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: colors["--color-bg"],
    theme_color: colors["--color-primary"],
    icons: manifestIcons,
  };
}
