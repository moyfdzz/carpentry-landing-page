# Architecture

How the site is built and how a change reaches production. Decisions and their reasons are in [adr/](adr/README.md). Status: the site is live at `https://www.carpinterialagosdelbosque.com` on Cloudflare Workers (CLB-7, CLB-25); the old Vercel project was deleted on 2026-11-26.

## The site

A static site: Astro renders every page to HTML at build time, so there is no server code and no database. The only code that runs in the browser is a few small scripts (`src/scripts`: phone menu, header and carousel; the FAQ is native `<details>` and there are no scroll animations) and, from CLB-15, one React island for the contact form (`src/islands/ContactForm.jsx`, loaded with `client:load`), which validates in the browser (`src/utils/contactValidation.js`) and sends the message as JSON to Web3Forms with `fetch`, so the visitor never leaves the site. The form never loses a message (CLB-41): it keeps what was typed before the island started, locks its fields while sending, gives up after 15 seconds saying the message may have arrived, and on any failure moves the focus to the message, whose WhatsApp link carries what the visitor wrote. The public access key comes from `PUBLIC_WEB3FORMS_ACCESS_KEY` at build time; without it the form offers WhatsApp instead. A captcha protects the form from spam (CLB-49): hCaptcha, which Web3Forms checks on its side. `src/utils/captcha.js` adds hCaptcha's script at the first touch of the form (so the page weighs the same until then, and no other page loads it), the widget is drawn above the short privacy notice, and its answer travels in the JSON as `h-captcha-response`; without an answer nothing is sent, and when the captcha cannot load or work the form offers WhatsApp with what the visitor wrote. The honeypot field stays. `/contacto?servicio=<slug>` picks a service in the form; the quote links of the service cards use it.

```mermaid
flowchart LR
  V[Visitor's browser] -->|HTML, CSS, JS, images| CF[Cloudflare Workers static assets]
  CF -->|301 redirects from _redirects| V
  V -->|contact form POST| W3F[Web3Forms]
  V -.->|captcha, at the first touch of the form| HC[hCaptcha]
  W3F -.->|checks the captcha answer| HC
  W3F -->|email| O[Owner's inbox]
  V -.->|mail to contacto@| ER[Cloudflare Email Routing]
  ER -->|forwards| O
```

- Pages: `/` (home), `/contacto`, `/aviso-de-privacidad` (the privacy notice) and `/servicios/<slug>`, one per service of `src/data/services.js` (`src/pages/servicios/[slug].astro`), linked from the name on each service card. `/index.html` and `/contact.html` redirect with a 301. An address without a file gets `404.html` (`src/pages/404.astro`) with the status 404: the site deploys static assets only, so this is the `assets.not_found_handling` setting of `wrangler.jsonc`, not code. The page passes `noindex` to `BaseLayout`, which then writes `<meta name="robots" content="noindex">` and no canonical link; the sitemap leaves it out by itself.
- The domain without `www` and plain `http` answer with 301s to the `https://www.` address, and `contacto@` forwards to the owner's inbox; both are dashboard settings ([deploy.md](deploy.md)).
- `build.format: "file"` emits `contacto.html`, which Cloudflare serves at `/contacto` without a trailing-slash redirect.
- `@astrojs/cloudflare` turns the Astro `redirects` into a `_redirects` file and adds immutable cache headers for `/_astro/*`.
- Security headers: Astro's `security.csp` writes a Content Security Policy `<meta>` tag on every page (only the site itself, plus `https://api.web3forms.com` for the contact form and `https://static.cloudflareinsights.com` for the visit statistics of [ADR-005](adr/005-visit-statistics.md), with hashes for Astro's inline scripts and styles and no `'unsafe-inline'`). `/contacto` alone also allows hCaptcha's origins (script, frame, style and requests), added in the frontmatter of the page with `Astro.csp`. The Cloudflare adapter cannot send those hashes as a header, so `public/_headers` sends the rest for every response ([ADR-004](adr/004-content-security-policy.md)): a CSP with `frame-ancestors 'none'` and the fetch rules that do not touch scripts, HSTS (no `includeSubDomains` or `preload`, owner, CLB-25), `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` and `Permissions-Policy`. Browsers enforce both policies.
- Images live in `src/assets/images/ai` and go through `<Image>` of `astro:assets`: at build time sharp makes WebP copies at several widths in `/_astro/`, so they get the immutable cache headers. The home hero is a `<picture>` (16:9 from 768 px, 4:5 below) loaded eagerly with `fetchpriority="high"`, as is the image of each service page; the rest load lazily.
- `public/` keeps only what needs a fixed URL: the favicon (`favicon.svg`, `favicon-32.png`), the phone icons (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`), all made from the logo symbol by `docs/brand/build_favicons.mjs`, and `og-image.jpg` (the 1200×630 share image). `site.webmanifest` is an endpoint (`src/utils/manifest.js`) built from the site config and the color tokens.
- Icons are inline SVGs imported as Astro components: interface icons from Lucide (`lucide-static`, ISC) and brand logos (Facebook, Instagram, WhatsApp) from `simple-icons` (CC0). No icon font, no CDN and no `astro-icon` ([ADR-003](adr/003-inline-svg-icons.md)). Interface icons take the class `icon` (1em, the color of the text); the footer social logos keep their networks' own colors.
- Search and sharing: each page passes its title and description (from `es.seo`) and its structured data to `BaseLayout`, whose `Seo` component writes the canonical link, Open Graph, Twitter and JSON-LD (`HomeAndConstructionBusiness` and `FAQPage` on the home page, `BreadcrumbList` on `/contacto` and the privacy notice, `Service` and `BreadcrumbList` on the service pages, built in `src/utils/seo.js` from the site config). Addresses come from `site.url`; the domain is written only in the site config (`site.url` and `site.email`).
- `@astrojs/sitemap` writes `sitemap-index.xml`; `robots.txt` and `/.well-known/security.txt` are endpoints rendered at build time (`src/utils/robots.js`, `src/utils/security.js`). robots.txt blocks AI training crawlers but not search or AI answer crawlers; security.txt points to the site email (or to the contact page if there were none), and every build renews its expiry date.

## How a change reaches production

```mermaid
flowchart LR
  T[Ticket CLB-N in carpentry-tickets] --> B[Branch type/CLB-N-slug in a worktree]
  B --> C[Commit with CLB-N scope: Husky, lint-staged, commitlint]
  C --> R[Review with code-review, then PR]
  R --> CI[GitHub Actions: checks, e2e, Lighthouse, PR title, security]
  CI --> M[Owner squash-merges into main]
  M --> D[Cloudflare Workers Builds deploys main]
```

- Every PR is checked by GitHub Actions: Quality checks (lint, format, types, unit tests, build), End-to-end tests (Playwright on a desktop and a Pixel 7 profile, with axe), Lighthouse, the PR title, and Security (gitleaks, CodeQL, dependency review).
- Only the owner merges, and only with squash. Production deploys from `main` through Cloudflare Workers Builds; other branches get a preview URL (CLB-7).

## Tests

- Unit tests (Vitest, jsdom, Testing Library) sit next to the code.
- End-to-end tests (`tests/e2e`) run against a fresh production build served by `astro preview`. A known problem that waits for another ticket is marked with `test.fail()` and that ticket.
- Accessibility: axe (WCAG 2.2 AA and best practices, zero violations) runs on every page and state (menu open, FAQ open, form errors, form sending, failed send, send with no answer, success dialog), with tests for the skip link, the phone menu with the keyboard, tap targets, and no sideways scroll at nine widths from 320 to 1920 px. No test replaces a try with a real screen reader.
- Visual changes are compared against `main` at 390, 768, 1024, 1440 and 1920 px.
- Performance: Lighthouse CI measures the home, contact and privacy pages and one service page on every PR with the phone profile (simulated slow network and processor), three runs each, against the build served with gzip by `scripts/serve-dist.mjs`, which does not send the headers of `_headers`. The budgets are in `lighthouserc.json`. These are lab numbers from the CI machine and its Chrome, not what real visitors get; production was measured once at launch, from a developer machine (CLB-25, 2026-11-26).

## Tracking

Tickets are issues in the private repository `moyfdzz/carpentry-tickets` (CLB-N = issue N), tracked in the Project "Carpentry tickets". The index of tickets and the owner's decisions are in [refactor-plan.md](refactor-plan.md). The pinned ticket CLB-30 lists what the owner must check in production.
