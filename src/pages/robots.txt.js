import { site } from "@config/site.js";
import { buildRobotsTxt } from "@utils/robots.js";
import { absoluteUrl } from "@utils/seo.js";

/**
 * robots.txt: lets search engines in, blocks AI training crawlers and points to the sitemap.
 * The address comes from the site config, like the canonical links.
 * @returns {Response} The robots.txt file.
 */
export function GET() {
  const sitemap = absoluteUrl("/sitemap-index.xml", site.url);
  return new Response(buildRobotsTxt(sitemap), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
