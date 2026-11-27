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
  // Content Security Policy as a <meta> tag on every page, with the hashes of the inline scripts
  // and styles Astro writes (the Cloudflare adapter cannot put them in a header). public/_headers
  // sends the directives a <meta> tag cannot carry (frame-ancestors) and the other headers.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self'",
        "font-src 'self'",
        // The contact form posts to Web3Forms from the browser.
        "connect-src 'self' https://api.web3forms.com",
        "manifest-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      // Cloudflare Web Analytics (ADR-005): Cloudflare adds its script to the pages of the
      // domain, and it reports to /cdn-cgi/rum of the site itself (connect-src 'self').
      scriptDirective: {
        resources: ["'self'", "https://static.cloudflareinsights.com"],
      },
    },
  },
  // The site has no Markdown code blocks; Shiki's inline styles would break the CSP above.
  markdown: { syntaxHighlight: false },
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
