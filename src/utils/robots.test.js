import { describe, expect, it } from "vitest";
import { aiTrainingCrawlers, buildRobotsTxt } from "./robots.js";

describe("robots.txt", () => {
  const text = buildRobotsTxt("https://example.com/sitemap-index.xml");

  it("lets every crawler in by default and points to the sitemap", () => {
    expect(text.startsWith("User-agent: *\nAllow: /\n")).toBe(true);
    expect(text).toContain(
      "\nSitemap: https://example.com/sitemap-index.xml\n",
    );
  });

  it("blocks each AI training crawler from the whole site", () => {
    for (const name of aiTrainingCrawlers) {
      expect(text).toContain(`User-agent: ${name}\nDisallow: /\n`);
    }
  });

  it("does not block search engines or AI search crawlers", () => {
    for (const name of [
      "Googlebot",
      "Bingbot",
      "OAI-SearchBot",
      "Claude-SearchBot",
    ]) {
      expect(text).not.toContain(`User-agent: ${name}`);
    }
  });
});
