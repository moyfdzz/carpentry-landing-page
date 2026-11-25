// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import cloudflare from "@astrojs/cloudflare";
import sitemap from "@astrojs/sitemap";
import { site } from "./src/config/site.js";

// https://astro.build/config
export default defineConfig({
  // Public address, used by the sitemap and robots.txt (canonical links read the site config).
  site: site.url,
  integrations: [
    react(),
    sitemap({
      // Same addresses as the canonical links: /contacto, not /contacto.html.
      serialize(item) {
        item.url = item.url.replace(/\.html$/, "");
        return item;
      },
    }),
  ],
  // Emit contacto.html so /contacto is served directly, with no trailing-slash redirect
  build: { format: "file" },
  // No sessions are needed (static site); this avoids provisioning a KV namespace.
  session: false,
  // Vitest runs the unit tests in jsdom, where the adapter's workerd runtime cannot start.
  adapter: process.env.VITEST
    ? undefined
    : cloudflare({ imageService: "compile" }),
  redirects: {
    "/index.html": { status: 301, destination: "/" },
    "/contact.html": { status: 301, destination: "/contacto" },
    // The old favicon (until CLB-13), for browsers and crawlers that saved its address.
    "/assets/favicon/carpentry.png": {
      status: 301,
      destination: "/favicon-32.png",
    },
  },
});
