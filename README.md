# carpentry-landing-page

Landing page for Carpintería Lagos del Bosque (Monterrey, Nuevo León). Built with Astro and deployed as a static site on Cloudflare.

The refactor plan and ticket index are in [`docs/refactor-plan.md`](docs/refactor-plan.md). How to contribute (tickets, branches, commits, PRs, checks) is in [`CONTRIBUTING.md`](CONTRIBUTING.md).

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

Git hooks (Husky) run lint-staged on commit and commitlint on the message. Commits use Conventional Commits with the ticket as scope, for example `feat(CLB-14): add services catalog`; a commit without a `CLB-N` scope is rejected. Copy `.env.example` to `.env` for local variables (never commit `.env`).

## Routes

| Path        | Page         |
| ----------- | ------------ |
| `/`         | Home         |
| `/contacto` | Contact form |

`/index.html` and `/contact.html` redirect to `/` and `/contacto` with a 301.
