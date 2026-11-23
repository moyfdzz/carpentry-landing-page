# ADR-001 Astro static site on Cloudflare Workers

Status: Accepted
Date: 2026-11-23
Tickets: CLB-2, CLB-7

## Context

The site was two hand-written HTML pages with CDN libraries, no build, no tests and no tooling, deployed on Vercel from a plain folder. It is a landing page for a one-person carpentry business: it needs good speed, search visibility and accessibility, an easy way to change copy and images, and very low running cost. The owner already uses Astro on Cloudflare Workers for another landing page (`holistic-spa-landing-page`) and wants the same stack and quality gates here.

## Decision

- One Astro project (version 7), JavaScript with JSDoc and `checkJs`, plain CSS with design tokens. Pages are prerendered: the output is static HTML, CSS and JS, with no server code and no database.
- One React island only, for the contact form (CLB-15). Everything else is Astro components.
- `@astrojs/cloudflare` with `imageService: "compile"` (images are optimized at build time) and `session: false` (no KV binding is needed). The adapter is turned off when `VITEST` is set, because workerd cannot start in jsdom.
- Deploy with Cloudflare Workers Builds from `main`; other branches get a preview URL (CLB-7). Configuration is `wrangler.jsonc`. Vercel stays live until the launch on the custom domain (CLB-25).
- The contact form posts straight to Web3Forms from the browser, so the site needs no backend. The access key is a public build variable (`PUBLIC_WEB3FORMS_ACCESS_KEY`, CLB-15).
- Old URLs keep working through Astro `redirects` (`/index.html`, `/contact.html`), which the adapter writes to `_redirects`. `build.format: "file"` makes `/contacto` answer 200 directly.

## Consequences

- No server to run, monitor or pay for; one pipeline from commit to production.
- Anything that needs server-side logic later (an API, a database) has to be added as on-demand routes on the same Worker, or as another service, in a new ADR.
- The third-party libraries of the old site (Swiper, ScrollReveal, simpleParallax, Font Awesome) are replaced by CSS and a small script in later tickets, to cut JavaScript.
- Tests that need the adapter run through `astro preview` (Playwright); unit tests run without it.

## Rejected alternatives

- **Staying on Vercel:** the Hobby plan is for non-commercial use, and the owner already runs another site on Cloudflare.
- **Plain HTML with a bundler, or another framework (Next.js, SvelteKit):** more JavaScript or more tooling for a two-page site, and a different stack from the owner's other project.
- **Tailwind:** the project has a small amount of CSS and uses tokens; it would add a build dependency without a clear gain.
- **A backend for the form:** more infrastructure for one email; Web3Forms is enough.
