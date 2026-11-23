# Deploying on Cloudflare Workers

The site is static: `npm run build` writes everything to `dist/client`, and Cloudflare serves those files from a Worker named `carpentry-landing-page` (see [ADR-001](adr/001-astro-cloudflare.md)). Deploys come from Cloudflare **Workers Builds**, connected to this repository. Only the owner changes anything in Cloudflare.

## How it works

- `wrangler.jsonc` holds the Worker name, the compatibility date and `keep_vars` (variables set in the dashboard survive a deploy).
- `npm run build` runs `astro build`. The Cloudflare adapter writes `dist/client/wrangler.json` and `.wrangler/deploy/config.json`, which tells `wrangler deploy` to use the generated configuration, so no `main` or `assets` entry is needed in `wrangler.jsonc`.
- `npx wrangler deploy --dry-run` after a build shows what would be uploaded without sending anything.
- `main` deploys to production. Any other branch is uploaded as a **version** with its own preview URL (`npx wrangler versions upload`), and Workers Builds comments the link on the pull request.
- The old Vercel project stays live until the launch on the custom domain (CLB-25).

## Settings of the build (owner, once)

In the Cloudflare dashboard: Workers & Pages, the Worker `carpentry-landing-page`, Settings, Builds (Connect to Git):

| Setting                              | Value                            |
| ------------------------------------ | -------------------------------- |
| Git repository                       | `moyfdzz/carpentry-landing-page` |
| Production branch                    | `main`                           |
| Root directory                       | `/`                              |
| Build command                        | `npm run build`                  |
| Deploy command                       | `npx wrangler deploy`            |
| Non-production branch deploy command | `npx wrangler versions upload`   |
| Builds for non-production branches   | enabled                          |

The Worker name in the dashboard must be exactly `carpentry-landing-page`, the `name` in `wrangler.jsonc`, or the build fails with a name mismatch. Node comes from `.nvmrc` (22).

## Build variables

Public values that the browser needs are build variables (Settings, Build, Variables and secrets), for example `PUBLIC_WEB3FORMS_ACCESS_KEY` from CLB-15. Never put a real value in the repository; only names go in `.env.example`.

## Checking a deploy

1. Open a pull request: Workers Builds adds a check and a comment with the preview URL. Open it on a phone and on a laptop.
2. After the merge, the production build runs on `main`. Open `https://carpentry-landing-page.<account>.workers.dev` (the exact address is on the Worker's page).
3. `/index.html` must answer with a 301 to `/`, and `/contact.html` with a 301 to `/contacto`.
