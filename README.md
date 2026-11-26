# carpentry-landing-page

Landing page for Carpintería Lagos del Bosque, a carpentry workshop in Monterrey, Nuevo León (Mexico). The site is in Spanish.

The site is being rebuilt in small tickets: the plan, the owner's decisions and the ticket index are in [`docs/refactor-plan.md`](docs/refactor-plan.md).

## Stack

- [Astro](https://astro.build) 7, static output, with one React 19 island for the contact form (from CLB-15)
- JavaScript with JSDoc and type checking (`checkJs`), plain CSS with design tokens
- Deployed on Cloudflare Workers through `@astrojs/cloudflare` (the migration from Vercel is CLB-7 and CLB-25)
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
```

The first time, install the Playwright browser with `npx playwright install chromium`. To use a Chrome or Chromium you already have, set `PLAYWRIGHT_CHROMIUM_PATH` to its executable instead. The e2e tests run on a desktop and a Pixel 7 profile.

Git hooks (Husky) run lint-staged on commit and commitlint on the message. Commits use Conventional Commits with the ticket as scope, for example `feat(CLB-14): add services catalog`; a commit without a `CLB-N` scope is rejected. Copy `.env.example` to `.env` for local variables (never commit `.env`); the contact form needs `PUBLIC_WEB3FORMS_ACCESS_KEY` to send, and without it offers WhatsApp instead.

## Folder map

| Path                            | What is in it                                                      |
| ------------------------------- | ------------------------------------------------------------------ |
| `src/pages`                     | One file per route                                                 |
| `src/layouts`, `src/components` | The base layout, header, footer and the section components         |
| `src/scripts`, `src/styles`     | The browser script and the CSS                                     |
| `src/assets/images/ai/`         | Site images, optimized at build time by `astro:assets`             |
| `public/`                       | Files served as they are (favicon, sharing image)                  |
| `tests/e2e`                     | Playwright tests (unit tests sit next to the code)                 |
| `docs/`                         | Plan, architecture, decision records (`adr/`) and notes for agents |
| `.github/`                      | Workflows, Dependabot and the PR template                          |
| `.claude/`                      | Claude Code settings, slash commands and the format hook           |

More detail: [`docs/architecture.md`](docs/architecture.md) for how it fits together, [`docs/deploy.md`](docs/deploy.md) for the Cloudflare deploy, [`CONTRIBUTING.md`](CONTRIBUTING.md) for the flow (tickets, branches, commits, PRs, checks), and [`CLAUDE.md`](CLAUDE.md) and [`docs/agent-notes.md`](docs/agent-notes.md) for working with Claude Code.

## Routes

| Path                   | Page                                                          |
| ---------------------- | ------------------------------------------------------------- |
| `/`                    | Home                                                          |
| `/contacto`            | Contact form                                                  |
| `/aviso-de-privacidad` | Privacy notice (LFPDPPP), linked above the form's send button |

`/index.html` and `/contact.html` redirect to `/` and `/contacto` with a 301.
