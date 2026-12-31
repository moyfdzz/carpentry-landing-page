# Carpintería Lagos del Bosque

Landing page of a carpentry workshop in Monterrey, Nuevo León (Mexico): custom furniture, restoration, repairs and installation. This file holds only public project facts. Personal rules (attribution, secrets, git confirmations) live in each developer's user-level settings; private notes go in `CLAUDE.local.md` (gitignored).

## Stack

Astro 7 (static, prerendered) with one React 19 island (the contact form, from CLB-15), JavaScript with JSDoc and `checkJs`, plain CSS with design tokens (no Tailwind), deployed on Cloudflare Workers through `@astrojs/cloudflare`, with `@astrojs/sitemap` for the sitemap. Vitest, Playwright with axe, Lighthouse CI, ESLint 9, Prettier, Husky, commitlint, GitHub Actions. Do not propose replacing these.

- The site is Spanish only. Every visible text lives in `src/copy/es.js` (business facts stay in `src/config/site.js`); a second language would be a sibling file with the same shape.
- Node 22.23.4 or newer (`engines`, `.nvmrc`).

## Commands

| Command                           | What it does                                                                |
| --------------------------------- | --------------------------------------------------------------------------- |
| `npm run dev`                     | Dev server at http://localhost:4321                                         |
| `npm run build`                   | Static build to `dist/` (client files in `dist/client`)                     |
| `npm run preview`                 | Serves the build with the Workers runtime                                   |
| `npm run lint` / `lint:fix`       | ESLint                                                                      |
| `npm run format` / `format:check` | Prettier (write / check)                                                    |
| `npm run check`                   | `astro check`: types of `.astro` files and JSDoc                            |
| `npm test`                        | Vitest unit tests (jsdom)                                                   |
| `npm run test:e2e`                | Playwright on desktop and Pixel 7, with axe, against a fresh build          |
| `/run-checks`                     | Slash command that runs all of the above and reports                        |
| `npm run test:lighthouse`         | Lighthouse CI budgets on the last build (`lighthouserc.json`); needs Chrome |

## Folder map

- `src/pages`: one file per route (`index.astro`, `contacto.astro`, `servicios/[slug].astro`, one page per service of the catalog, and `404.astro`, which Cloudflare serves at any address that does not exist)
- `src/config/site.js`: **every fact about the business** (name, phone, WhatsApp, email, area, hours, founding year, social profiles, featured posts). Components read it with `import { site } from "@config/site.js"`; a test fails if a component or script repeats the name, the phone or WhatsApp number, a social profile or a featured post. `null` means "not decided yet" and the site hides what depends on it. `src/utils/experience.js` computes the "25+ years" (rounded down to a multiple of five) and the footer year; both are fixed when the site is built, so a build after New Year keeps them current.
- `src/copy/es.js`: **every visible text** of the site, read with `import { es } from "@copy/es.js"`. Sentences that mention a business fact (hours, cities, payment methods) are built from `site.js` there. A test fails if a component writes text in its markup or if a text is in capitals.
- `src/utils/seo.js`, `robots.js`, `security.js`: structured data, robots.txt and security.txt, built from `site.js`; the `Seo` component and the endpoints in `src/pages` use them. Page titles and descriptions are in `es.seo`
- `src/data/services.js`: the services catalog (id, slug, icon, image, in the order the site shows them), merged with each service's texts from `es.services.items`; the cards and the service pages read it
- `src/data/phoneCountries.js`: the countries of the contact form's phone list and their calling codes (CLB-56); the names come from `Intl.DisplayNames` when the site is built
- `src/layouts`, `src/components`: `BaseLayout`, header, footer, section components
- `src/islands`: the React contact form and its success dialog (CLB-15); the validation is in `src/utils/contactValidation.js`, the captcha (hCaptcha, loaded at the first touch of the form, CLB-49) in `src/utils/captcha.js`, and the texts reach it as a prop from `es.contact.form`
- `src/scripts`: the browser scripts, each with its tests: `menu.js` (the phone menu, a modal dialog while open), `header.js` (slim header after scrolling and menu highlight), `skipLink.js` (moves the focus to the content) and `carousel.js` (service cards). The site has no scroll animations (owner decision, CLB-23)
- `src/styles`: `tokens.css` (the only place with color, size and timing values), `global.css` (base styles, focus ring, reduced motion) and the page stylesheets
- `src/assets/images/ai/`: the site images (WebP, under 200 KB each), used with `<Image>` of `astro:assets` through the `@assets` alias; `docs/ai-images.md` says how they are made
- `src/assets/brand/`: the logo (pine and lake, CLB-27) in six SVG versions, made by `docs/brand/build_logo.py`; `docs/brand.md` says which one to use where. The header and footer show it as an image, because its name is drawn as outlines and needs no extra font
- `docs/brand/social/`: the profile, cover and Instagram highlight images the owner uploads (CLB-29), made by `docs/brand/build_social.mjs`; not part of the site
- `public/`: static files served as they are (favicon and phone icons made by `docs/brand/build_favicons.mjs`, `og-image.jpg`); `site.webmanifest` is an endpoint in `src/pages`
- `tests/e2e`: Playwright tests. Unit tests sit next to the code as `*.test.js` or `*.test.jsx`
- `scripts/serve-dist.mjs`: serves `dist/client` with gzip on port 4322 for Lighthouse CI; the pages measured and the budgets are in `lighthouserc.json` (CLB-24)
- `astro.config.mjs`: redirects (`/index.html`, `/contact.html`), `build.format: "file"`, the Cloudflare adapter (off under Vitest)
- `docs/`: [refactor-plan.md](docs/refactor-plan.md) (plan, owner decisions, ticket index), [agent-notes.md](docs/agent-notes.md), [architecture.md](docs/architecture.md) and `docs/adr/` (one record per major decision)
- `.claude/`: `settings.json` (no attribution, the format hook, `ask` for `git restore`), `commands/` (`/start-ticket`, `/run-checks`, `/handoff`), `hooks/format.mjs`
- `.github/`: workflows (CI, PR title, Security), Dependabot, the PR template

## Conventions

- One ticket (`CLB-N`) per branch, cut from an up-to-date `main`, e.g. `feature/CLB-14-services-catalog`. Tickets are issues of the **private** repository `moyfdzz/carpentry-tickets`, titled `CLB-N: <title>`, with the issue number equal to N, and a GitHub Project "Carpentry tickets" (Todo, In Progress, In Review, Done). They are private because they can hold findings that are not fixed yet: never copy their text into this public repository, a PR or a commit message. Use `gh issue ... --repo moyfdzz/carpentry-tickets`.
- Conventional Commits with the ticket as scope: `feat(CLB-12): add services catalog`. commitlint enforces the `CLB-N` scope and a header of at most 100 characters. Never write close, closes or fixes next to a ticket number.
- Git hooks (Husky): gitleaks looks for secrets in the staged changes (rules in `.gitleaks.toml`, accepted findings in `.gitleaksignore`; it must be installed, CLB-48), lint-staged runs ESLint and Prettier on staged files, and commitlint checks the message. Never bypass them with `--no-verify`.
- PR with squash merge (the only type allowed), merged by the owner. The PR description says what changed, why, and how it was checked, using the template.
- Code, commits, PRs, tickets and technical docs are in English; the site copy is in Spanish.
- Colors, type sizes, spacing, radii, shadows and timings come from `src/styles/tokens.css` as `var(--token)`; a test fails on any color written as a value elsewhere. Another test checks the contrast of every text and background pair of the palette (WCAG AA); a new color pair goes in `tokens.test.js`. The palette is one brand hue (walnut brown) plus cream and beige: do not add a second brand color, a green or an accent without the owner. The exceptions the owner approved are WhatsApp green (`--color-whatsapp`), for the floating WhatsApp button only, and the Facebook and Instagram colors (`--color-facebook`, `--color-instagram-*`), for their logos in the footer only.
- Icons are inline SVGs imported as components: Lucide (`lucide-static/icons/<name>.svg`) for the interface, with the class `icon`, and `simple-icons` for brand logos. Never an icon font or a CDN; a test fails if Font Awesome comes back.
- Fonts: Fraunces (headings and logo) and Inter (text), both variable and self-hosted with `@fontsource-variable` (a Spanish page downloads only the Latin files; other subsets load on demand if a character needs them; the h1 font is preloaded in `BaseLayout`). Never link to Google Fonts or add a font that is not variable: every weight must be a real one, never a browser-made bold. A test fails on a font request that is not to the site itself.
- A call to action is a real link or button: use `Button` (`href` makes it a link). Never an `onclick` that changes `window.location`. The keyboard focus ring comes from `global.css`; never remove an outline.
- Accessibility (checked by `tests/e2e/a11y.spec.js`, `menu.spec.js`, `responsive.spec.js` and `large-font.spec.js`): one `h1` per page and no skipped heading level; every link and button at least 44 by 44 px (links inside a sentence excepted); all content inside a landmark; no sideways scroll from 320 to 1920 px; a header that holds with a browser font of 16 to 32 px; zero axe violations (WCAG 2.2 AA and best practices). A new page or state is added to those specs.
- The header and its menu change layout at widths in `em` (`64em`, `80em`), which follow the font size set in the browser; `WIDE` in `src/scripts/menu.js` is the same breakpoint. Never turn them back into pixels. The rest of the site still uses pixel breakpoints.
- JSDoc on every exported function and component; ESLint enforces it. Keep pages accessible and usable on a phone; check a visual change at 390, 768, 1024, 1440 and 1920 px.
- GitHub Actions are pinned to a full commit hash with the version in a comment. Dependabot proposes updates weekly; never switch a pin to a floating tag. ESLint stays on v9.
- Secrets never go in the repo (it is public): names only in `.env.example`; real values in `.env` (ignored) or as Cloudflare variables and secrets.
- Before each commit: `/run-checks`, then review `git diff --staged`. Stage named files, never `git add .`.
- A change to the stack or to a major decision adds a new ADR (and marks the old one as superseded) instead of rewriting history.
