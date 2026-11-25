import { site } from "@config/site.js";
import { es } from "@copy/es.js";
import { readColorTokens } from "@utils/contrast.js";
import { buildManifest } from "@utils/manifest.js";
import tokensCss from "../styles/tokens.css?raw";

/**
 * site.webmanifest: the name, colors and icons a phone uses when the site is added to its home
 * screen. Built from the site config and the color tokens, so it never repeats them.
 * @returns {Response} The manifest.
 */
export function GET() {
  const manifest = buildManifest(
    site,
    es.seo.home.description,
    readColorTokens(tokensCss),
  );
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
  });
}
