# carpentry-landing-page

Landing page for Carpintería Lagos del Bosque, a carpentry workshop in Monterrey, Nuevo León (Mexico). The site is in Spanish.

The site is being rebuilt in small tickets: the plan, the owner's decisions and the ticket index are in [`docs/refactor-plan.md`](docs/refactor-plan.md).

## Stack

- [Astro](https://astro.build) 7, static output, with one React 19 island for the contact form (from CLB-15)
- JavaScript with JSDoc and type checking (`checkJs`), plain CSS with design tokens
- Deployed on Cloudflare Workers through `@astrojs/cloudflare`, live at <https://www.carpinterialagosdelbosque.com>
- Vitest, Playwright with axe, ESLint 9, Prettier, Husky, commitlint, GitHub Actions

## Development

Requires Node 22 (see `.nvmrc`).

```sh
npm install
npm run dev       # dev server on http://localhost:4321
npm run build     # static build to dist/
npm run preview   # serve the build locally
npm run check     # type check (JSDoc / checkJs)
npm run lint      # ESLint (lint:fix to autofix)
npm run format    # Prettier (format:check to only verify)
npm test          # unit tests (Vitest, jsdom, Testing Library)
npm run test:e2e  # end-to-end and accessibility tests (Playwright + axe) against a fresh build
npm run test:lighthouse  # Lighthouse CI budgets on dist/ (run npm run build first; needs Chrome)
```

The first time, install the Playwright browser with `npx playwright install chromium`. To use a Chrome or Chromium you already have, set `PLAYWRIGHT_CHROMIUM_PATH` to its executable instead. The e2e tests run on a desktop and a Pixel 7 profile.

Lighthouse CI measures `/`, `/contacto`, `/aviso-de-privacidad` and one service page (they share a template) three times each with the phone profile, served with gzip by `scripts/serve-dist.mjs`, and fails below these budgets (`lighthouserc.json`, median of the three runs): performance 90, accessibility, best practices and SEO 95, LCP 2.5 s, CLS 0.1, 88 kB of JavaScript files on any page, and a weight limit per page (everything the page downloads, and its images alone; on the home page also its HTML, which holds its inline scripts), set about 20% above what each page weighed when the limit was written. The reports are written to `.lighthouseci/reports/`; on a pull request they are the `lighthouse-reports` file of the CI run.

Git hooks (Husky) look for secrets in the staged changes with [gitleaks](https://github.com/gitleaks/gitleaks), run lint-staged on commit and commitlint on the message. gitleaks must be installed (on Windows, `winget install Gitleaks.Gitleaks`), or the hook refuses the commit and says how to install it. Commits use Conventional Commits with the ticket as scope, for example `feat(CLB-14): add services catalog`; a commit without a `CLB-N` scope is rejected. Copy `.env.example` to `.env` for local variables (never commit `.env`); the contact form needs `PUBLIC_WEB3FORMS_ACCESS_KEY` to send, and without it offers WhatsApp instead.

## Folder map

| Path                            | What is in it                                                      |
| ------------------------------- | ------------------------------------------------------------------ |
| `src/pages`                     | One file per route                                                 |
| `src/layouts`, `src/components` | The base layout, header, footer and the section components         |
| `src/scripts`, `src/styles`     | The browser script and the CSS                                     |
| `src/assets/images/ai/`         | Site images, optimized at build time by `astro:assets`             |
| `public/`                       | Files served as they are (favicon, sharing image)                  |
| `scripts/`                      | The static server that Lighthouse CI measures, and unit tests      |
| `tests/e2e`                     | Playwright tests (unit tests sit next to the code)                 |
| `docs/`                         | Plan, architecture, decision records (`adr/`) and notes for agents |
| `docs/brand/`                   | Scripts that draw the logo, icons and social media images          |
| `.github/`                      | Workflows, Dependabot and the PR template                          |
| `.claude/`                      | Claude Code settings, slash commands and the format hook           |

More detail: [`docs/architecture.md`](docs/architecture.md) for how it fits together, [`docs/deploy.md`](docs/deploy.md) for the Cloudflare deploy, [`CONTRIBUTING.md`](CONTRIBUTING.md) for the flow (tickets, branches, commits, PRs, checks), and [`CLAUDE.md`](CLAUDE.md) and [`docs/agent-notes.md`](docs/agent-notes.md) for working with Claude Code.

## Routes

| Path                   | Page                                                          |
| ---------------------- | ------------------------------------------------------------- |
| `/`                    | Home                                                          |
| `/servicios/<slug>`    | One page per service of `src/data/services.js`                |
| `/contacto`            | Contact form                                                  |
| `/aviso-de-privacidad` | Privacy notice (LFPDPPP), linked above the form's send button |

`/index.html` and `/contact.html` redirect to `/` and `/contacto` with a 301. Any other address gets the 404 page (`src/pages/404.astro`) with the status 404: it has links to the home page, the services and the contact page, is marked `noindex` and is not in the sitemap. Lighthouse CI does not measure it (its SEO budget cannot pass on a page that asks not to be indexed).
