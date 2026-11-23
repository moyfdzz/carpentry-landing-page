// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import cloudflare from "@astrojs/cloudflare";

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  // Emit contacto.html so /contacto is served directly, with no trailing-slash redirect
  build: { format: "file" },
  adapter: cloudflare({ imageService: "compile" }),
  redirects: {
    "/index.html": { status: 301, destination: "/" },
    "/contact.html": { status: 301, destination: "/contacto" },
  },
});
