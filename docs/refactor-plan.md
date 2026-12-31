# Refactor plan 2026

Full refactor of the "Carpintería Lagos del Bosque" landing page. Approved on 2026-11-23.
The tickets in [`moyfdzz/carpentry-tickets`](https://github.com/moyfdzz/carpentry-tickets) are the source of truth for the work; this document is the source of truth for decisions. Update it in the PR of any ticket that changes a decision.

## Why

The current site (Feb 2025) is two hand-written HTML pages with no build, tooling or tests, deployed on Vercel. Main problems:

- `lang="en"` on a Spanish site; no meta description, Open Graph, JSON-LD, sitemap or robots.
- About 14 MB of images (JPGs up to 7360 px).
- `index.js` throws a TypeError on the home page; the name field is not validated in the form.
- 3 undefined CSS variables and 14 colors with no system.
- Focus outlines removed, menu toggles are `<div>`, several `<h1>` per page.
- Unpinned CDN libraries (Swiper, ScrollReveal, simpleParallax, Font Awesome).
- The Web3Forms access key is hardcoded.
- The copy says "10+ services" but shows 8.

The goal is to repeat the refactor of `holistic-spa-landing-page` (same stack, same one-ticket-one-PR flow, same quality gates, same content approach) with the improved workflow of SagaShelf.

## Owner decisions

- Hosting: **Cloudflare Workers** (Workers Builds). Vercel stayed live until launch; the owner deleted that project on 2026-11-26.
- Domain (2026-11-26, CLB-25): **carpinterialagosdelbosque.com**, bought in Cloudflare; the main address has `www`. A `contacto@` address forwards to the owner's inbox (added to the launch). The phone menu says "Enviar correo" because the address is too long for it. HSTS stays without `includeSubDomains` or `preload` for now. At the end of the launch the `main` ruleset was created (it had been missing) and Lighthouse stays a check that is not required. The Web3Forms key is not restricted to the domain, a paid feature; if spam arrives, add their captcha.
- Visit statistics (2026-11-26, CLB-25): keep **Cloudflare Web Analytics**, which Cloudflare turns on for the domain; the policy allows its script and the privacy notice describes it ([ADR-005](adr/005-visit-statistics.md)).
- **Spanish only**, with copy centralized so English can be added later.
- **Photorealistic** AI images made with Gemini.
- Palette: **one brand hue, walnut brown, plus cream and beige** (changed on 2026-11-23 in CLB-8; it was Nogal + salvia with a green primary and a copper accent). Background `#F7F3EC`, surface `#EFE6D8`, text `#2B2118`, primary `#5B4230`, hover `#3F2D20`, border `#8A7A68`. Same visual language as masajesrelaxmty.com (light header with a beige pill on the active and hovered link, brand-colored buttons, a rounded dark callout card, a dark footer), in brown. The logo prompts of the plan (green `#3F5A45` on cream) must use the brown instead (CLB-27). One exception (owner, 2026-11-24, CLB-16): the floating WhatsApp button is WhatsApp green, `#1DA851` (WhatsApp's `#25D366` is too light for a white icon), and nothing else uses it. A second exception (owner, 2026-11-24, CLB-13): the Facebook and Instagram logos of the footer use each network's own colors (`--color-facebook`, `--color-instagram-*`).
- Fonts **Fraunces** (headings, logo) + **Inter** (body), self-hosted.
- New logo and social media kit.
- Language: code, commits, PRs, tickets and technical docs in English; site copy and `docs/ai-images.md` in Spanish.
- Standing order: when checks are green, push the ticket branch and open its PR without asking. Merge, deploy, Cloudflare/DNS and CI/secrets/permissions still need the owner.

## Target stack

- **Framework:** Astro 7 with a single React 19 island (the contact form). JavaScript with JSDoc and `checkJs`; aliases `@components @layouts @data @config @utils`.
- **Deploy:** `@astrojs/cloudflare` (`imageService: "compile"`, `wrangler.jsonc`). 100% static and prerendered, no backend.
- **Integrations:** `@astrojs/sitemap`, `@fontsource-variable` fonts. Icons: Lucide (`lucide-static`) and simple-icons as inline SVG components, without `astro-icon` (changed in CLB-13, [ADR-003](adr/003-inline-svg-icons.md)).
- **Styles:** plain CSS with tokens (`src/styles/tokens.css`, `global.css`, scoped `<style>`). No Tailwind.
- **Quality:** ESLint 9 flat config (astro, jsx-a11y, react, jsdoc), Prettier, Husky + lint-staged, commitlint, `.editorconfig`, `.nvmrc` (Node 22 LTS).
- **Tests:** Vitest (jsdom, Testing Library), Playwright (desktop and Pixel 7) with axe, Lighthouse CI.
- **Removed:** Swiper, ScrollReveal, simpleParallax, Font Awesome CDN. Replaced by a CSS `scroll-snap` carousel and Lucide icons. The scroll fade-in is removed and nothing replaces it (owner, 2026-11-25, CLB-23; the plan first asked for an own `reveal.js`).

Structure: `public/`, `src/{assets, pages, views, layouts, components, islands, data, config, utils, scripts, styles}`, `tests/e2e`, `docs/`. Files from holistic-spa are adapted, not copied blindly.

## Workflow

- **Tickets:** GitHub Issues in the private repo `moyfdzz/carpentry-tickets`. Title `CLB-N: ...`, issue number equals N. Project "Carpentry tickets" (Status: Todo, In Progress, In Review, Done). Milestones M1 to M4. Labels: `feature`, `improvement`, `content`, `chore`, `docs`, `ci-cd`, `bug`, `seo`, `a11y`, `owner-action`.
- **Never** write close/closes/fixes next to a ticket number. Close the ticket by hand after the owner merges.
- **Branches:** `type/CLB-N-slug` from an up-to-date `main` (`feature/`, `fix/`, `chore/`, `docs/`, `content/`).
- **Commits and PR titles:** Conventional Commits with the ticket as scope, for example `feat(CLB-14): add services catalog`. The PR template has `Ticket: CLB-N`.
- **Merge:** squash, done by the owner only. One ticket, one PR, one session; big tickets get a plan first.
- **Status:** In Progress when starting, In Review when the PR opens, Done after merge.
- **Agent workflow (from SagaShelf):** `docs/agent-notes.md`, `/handoff` with the state in a Claude Code memory note (`CLAUDE.local.md` until CLB-33; owner, 2026-11-26), `/start-ticket`, `/run-checks`, `/code-review` on code PRs, a format hook, security workflow (gitleaks, CodeQL, dependency review), SHA-pinned Actions, PR template with "Not run, and why".
- **CI:** quality checks (lint, format, check, test, build), e2e, Lighthouse on PRs, PR title (commitlint).
- **Hosting caveat:** GitHub does not enforce rulesets on private repos of the Free plan. Making the code repo public (after rotating the Web3Forms key) is recommended; the decision is the owner's and lives in CLB-5.

## Improvements over holistic-spa

1. GitHub Issues + Projects instead of Linear (free, enforced issue form).
2. CLAUDE.md, slash commands, CONTRIBUTING and ADRs written in M1, not at the end.
3. Web3Forms key read from `PUBLIC_WEB3FORMS_ACCESS_KEY`, rotated (restricting it to the domain is paid and not in use); honeypot `botcheck`; `fetch` with a success dialog.
4. Three CDN libraries replaced by CSS and a small script (home JS budget at most 100 KB).
5. Optional per-service pages for local SEO (CLB-19) and a real-work gallery (CLB-20).

## Ticket index

Status as of 2026-12-25. Keep this table up to date in each PR.

| Ticket | Title                                                    | Milestone             | Status    |
| ------ | -------------------------------------------------------- | --------------------- | --------- |
| CLB-1  | Ticket infrastructure, refactor plan and PR template     | M1 · Foundation       | Done      |
| CLB-2  | Scaffold Astro and port the site 1:1                     | M1 · Foundation       | Done      |
| CLB-3  | Quality tooling: ESLint, Prettier, Husky, commitlint     | M1 · Foundation       | Done      |
| CLB-4  | Testing setup: Vitest, Playwright and axe                | M1 · Foundation       | Done      |
| CLB-5  | CI, security workflow, Dependabot and CONTRIBUTING       | M1 · Foundation       | Done      |
| CLB-6  | Agent docs: CLAUDE.md, agent notes, slash commands, ADRs | M1 · Foundation       | Done      |
| CLB-7  | Deploy on Cloudflare Workers Builds                      | M1 · Foundation       | Done      |
| CLB-8  | Design system: tokens and base components                | M2 · Design & Content | Done      |
| CLB-9  | Central site config                                      | M2 · Design & Content | Done      |
| CLB-10 | Rewrite site copy                                        | M2 · Design & Content | Done      |
| CLB-11 | AI images guide                                          | M2 · Design & Content | Done      |
| CLB-12 | Generate and integrate AI images                         | M2 · Design & Content | Done      |
| CLB-13 | Icons, favicon and web manifest                          | M2 · Design & Content | Done      |
| CLB-27 | New logo                                                 | M2 · Design & Content | Done      |
| CLB-28 | New typography: Fraunces and Inter                       | M2 · Design & Content | Done      |
| CLB-29 | Social media kit                                         | M2 · Design & Content | Done      |
| CLB-14 | Services catalog with descriptions                       | M3 · Features         | Done      |
| CLB-15 | Contact form island                                      | M3 · Features         | Done      |
| CLB-16 | WhatsApp button and contact links                        | M3 · Features         | Done      |
| CLB-17 | Accessible FAQ                                           | M3 · Features         | Done      |
| CLB-18 | SEO: meta, structured data, sitemap and robots           | M3 · Features         | Done      |
| CLB-19 | Service pages (optional)                                 | M3 · Features         | Done      |
| CLB-20 | Real work gallery and testimonials (optional)            | M3 · Features         | Todo      |
| CLB-21 | Privacy notice                                           | M3 · Features         | Done      |
| CLB-22 | Security headers                                         | M3 · Features         | Done      |
| CLB-23 | Accessibility and responsive QA                          | M4 · QA & Launch      | Done      |
| CLB-24 | Lighthouse CI with budgets                               | M4 · QA & Launch      | Done      |
| CLB-25 | Launch on the custom domain                              | M4 · QA & Launch      | Done      |
| CLB-26 | CHANGELOG 2.0.0                                          | M4 · QA & Launch      | Todo      |
| CLB-30 | Owner checks in production (pinned)                      | M4 · QA & Launch      | Todo      |
| CLB-31 | Dependabot ignore rules for plan majors                  | M1 · Foundation       | Done      |
| CLB-32 | Dependabot alerts: remove simple-parallax-js             | M3 · Features         | Done      |
| CLB-33 | Keep the state of the day in the memory note             | M1 · Foundation       | Done      |
| CLB-34 | Run npm ci in the main checkout after a pull             | M1 · Foundation       | Done      |
| CLB-35 | Keep a pending lesson in the state note in /handoff      | M1 · Foundation       | Done      |
| CLB-36 | Business facts: closing time, cities, no workshop visits | M5 · Audit 2026-12    | Done      |
| CLB-37 | Notice that the images are illustrative                  | M5 · Audit 2026-12    | Done      |
| CLB-38 | How we work section and FAQ answers                      | M5 · Audit 2026-12    | Done      |
| CLB-39 | Rework the About section                                 | M5 · Audit 2026-12    | Done      |
| CLB-40 | Privacy notice update and short notice by the form       | M5 · Audit 2026-12    | Done      |
| CLB-41 | Contact form reliability: slow start, timeout, errors    | M5 · Audit 2026-12    | Done      |
| CLB-42 | Contact form fields and validation                       | M5 · Audit 2026-12    | Done      |
| CLB-43 | 404 page                                                 | M5 · Audit 2026-12    | Done      |
| CLB-44 | Header holds with a large browser font                   | M5 · Audit 2026-12    | Done      |
| CLB-45 | Home page layout fixes                                   | M5 · Audit 2026-12    | Done      |
| CLB-46 | Right image sizes for the service cards                  | M5 · Audit 2026-12    | Done      |
| CLB-47 | Lighthouse weight budgets                                | M5 · Audit 2026-12    | Done      |
| CLB-48 | Secret scan before every commit                          | M5 · Audit 2026-12    | Done      |
| CLB-49 | Captcha on the contact form                              | M5 · Audit 2026-12    | Dropped   |
| CLB-50 | Security housekeeping from the audit                     | M5 · Audit 2026-12    | In Review |
| CLB-56 | Country selector for the phone field                     | M5 · Audit 2026-12    | Done      |
| CLB-57 | Migrate to @astrojs/cloudflare 15                        | M5 · Audit 2026-12    | Todo      |
| CLB-58 | Wording of the phone error for other countries           | M5 · Audit 2026-12    | Todo      |
| CLB-59 | Questions section in two columns with cards              | M5 · Audit 2026-12    | Done      |

## Order and dependencies

- M1 is sequential: CLB-1 → 2 → 3 → 4 → 5 → 6 → 7.
- After M1, M2 and M3 can overlap:
  - CLB-8 (tokens), CLB-27 (logo) and CLB-28 (fonts) go first in M2; CLB-27 comes before CLB-13 and CLB-29.
  - CLB-9 (config) comes before CLB-15, CLB-16 and CLB-18.
  - CLB-11 comes before CLB-12.
  - CLB-14 comes before CLB-18 and CLB-19.
- M4 closes the project: QA, Lighthouse budgets, launch, changelog.
- M5 holds the tickets that came out of the audit of December 2026 (from CLB-36 on); CLB-20 stopped being optional with it. Each one adds its row to the index in its own PR and never earlier, since the title of an open ticket can hint at something that is not fixed yet.

## Content notes

- **Services (owner confirmed 2026-11-24):** seven services: custom furniture, office furniture, home furniture, restoration, painting and finishes, repair, installation. "Fábrica de muebles" meant building furniture from scratch to the client's measurements and design, so it is part of custom furniture, not a service of its own. Kitchens and closets go inside the services, depending on each project. The workshop does not sell ready-made furniture: everything is made to order. Structure in `src/data/services.js` (`{ id, slug, icon, image }`), texts in `src/copy/es.js` (`name, alt, summary, description, includes[], idealFor`). The About count comes from the catalog.
- **Open questions for the owner:** warranty, deposit, payment methods and coverage area for the FAQ.
- **Hero draft:** H1 "Muebles de madera a medida, hechos a mano en Monterrey"; CTAs "Cotizar mi proyecto" and "Ver servicios". The "20+ years" figure is computed from the founding year in the central config.
- **Images:** prompts, sizes and license table live in `docs/ai-images.md` (CLB-11). Style: warm editorial photography, walnut, oak and cream tones (no green or colored accents), no text, logos or recognizable faces. Export WebP at quality 80, under 200 KB each.
- **Logo and social kit:** the owner chose "pine and lake" (2026-11-24) from five rounds of concepts that Claude drew directly as SVG, instead of the Gemini concepts first planned; the name is set in Fraunces and turned into outlines, never generated. Files, uses and sizes: `docs/brand.md`. Social assets go in `docs/brand/social/` (outside the site), made by `docs/brand/build_social.mjs` (CLB-29). The owner chose on 2026-11-26: covers with the logo only (no tagline, no phone number), and five Instagram highlight covers (custom furniture, restoration, repair, installation, contact).

- **Service pages** (CLB-19, owner, 2026-11-26): `/servicios/<slug>` uses only the texts of the catalog, with no new facts about the workshop; its title is "<service> en Monterrey", without the workshop name, which would pass the 60 characters of a title; the name on each card is the link to the page; Lighthouse measures one of the seven pages, since they share a template.

## Data needed from the owner

- Domain and Cloudflare account (CLB-7, CLB-25).
- WhatsApp number, contact email, address or area, hours, founding year, municipalities served (CLB-9).
- Rotate and restrict the Web3Forms key (CLB-15).
- Real work photos and testimonials with consent (CLB-20, optional).
- Public or private repo (CLB-5).

## Verification

- Per ticket: lint, format check, type check, unit tests, build, e2e, and Lighthouse when layout or performance changes. Review the Cloudflare preview on desktop and mobile.
- CLB-2: visual comparison of the port against the current site at 1440 px and 390 px.
- CLB-18: e2e tests for title, description (70 to 175 characters), canonical, Open Graph, JSON-LD, robots and sitemap.
- CLB-23: axe with no violations on all pages and states; keyboard, tap targets and nine screen widths.
- CLB-15: unit tests for validation plus a real submission from the preview, done by the owner.
- CLB-25: Lighthouse on production, sitemap in Search Console, 301 redirects verified.
