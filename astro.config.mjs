// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import cloudflare from "@astrojs/cloudflare";

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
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
  },
});
