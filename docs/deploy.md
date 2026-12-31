# Deploying on Cloudflare Workers

The site is static: `npm run build` writes everything to `dist/client`, and Cloudflare serves those files from a Worker named `carpentry-landing-page` (see [ADR-001](adr/001-astro-cloudflare.md)). Deploys come from Cloudflare **Workers Builds**, connected to this repository. Only the owner changes anything in Cloudflare.

## How it works

- `wrangler.jsonc` holds the Worker name, the compatibility date, `keep_vars` (variables set in the dashboard survive a deploy), and the two switches of the `workers.dev` addresses: `workers_dev: false` (production answers only at its own domain, not at `carpentry-landing-page.<account>.workers.dev`, which would be a second copy of the site; CLB-50) and `preview_urls: true` (the preview addresses of pull requests stay on). A deploy applies both, so a change made to them in the dashboard lasts only until the next one.
- `npm run build` runs `astro build`. The Cloudflare adapter writes `dist/client/wrangler.json` and `.wrangler/deploy/config.json`, which tells `wrangler deploy` to use the generated configuration, so no `main` or `assets` entry is needed in `wrangler.jsonc`.
- `npx wrangler deploy --dry-run` after a build shows what would be uploaded without sending anything.
- `main` deploys to production. Any other branch is uploaded as a **version** with its own preview URL (`npx wrangler versions upload`), and Workers Builds comments the link on the pull request.
- The site is served at `https://www.carpinterialagosdelbosque.com` (CLB-25). The old Vercel project was deleted on 2026-11-26.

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

## Domain and email (owner, done on 2026-11-26)

`carpinterialagosdelbosque.com` is registered with Cloudflare Registrar, in the same account as the Worker, and renews every year. The main address has `www`; `site.url` in `src/config/site.js` holds it. These settings live only in the dashboard, not in the repository:

| Where                           | Setting                                                                                                                                 |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Worker, Domains                 | Custom domain `www.carpinterialagosdelbosque.com`, for production                                                                       |
| DNS, Records                    | `A` record `@` to `192.0.2.1`, proxied: a placeholder, so Cloudflare receives the visits it redirects                                   |
| Rules, Redirect Rule            | `https://carpinterialagosdelbosque.com/*` to `https://www.carpinterialagosdelbosque.com/${1}`, 301, keeping the query string            |
| SSL/TLS                         | Encryption mode Full (strict); Edge Certificates, Always Use HTTPS on                                                                   |
| Compute, Email Service, Routing | `contacto@` forwards to the owner's inbox (verified destination). Receiving only: sending goes through Resend, described below          |
| Web Analytics                   | On, automatic setup (the default of a proxied domain): Cloudflare adds its script to the pages ([ADR-005](adr/005-visit-statistics.md)) |

**Sending as `contacto@`** (owner, 2026-12-14): the owner's Gmail has it as a "Send mail as" address through the SMTP server of Resend (free plan, `smtp.resend.com`, port 465), with a Resend API key named `gmail-send-as` that has sending access only. Resend needs these DNS records: `send` and `rsend` (`CNAME`, DNS only), `resend._domainkey` (`TXT`) and `_dmarc` with `p=none` (`TXT`). Receiving stays off in Resend, so Email Routing keeps the `MX` records of the root domain. Cloudflare Email Sending was ruled out: on Workers Free it sends only to verified addresses.

## Checking a deploy

1. Open a pull request: Workers Builds adds a check and a comment with the preview URL. Open it on a phone and on a laptop.
2. After the merge, the production build runs on `main`. Open `https://www.carpinterialagosdelbosque.com`.
3. `/index.html` must answer with a 301 to `/`, and `/contact.html` with a 301 to `/contacto`. The production `workers.dev` address must not serve the site, and the preview link of an open pull request must still open.
4. After a change in the dashboard: `http://` and the address without `www` must end, with 301s, at the `https://www.` address of the same page.

## Search Console

In Indexing → Pages, "Page with redirect" for the `http://` and the non-www home page is expected: both answer 301 to `https://www`. The `/contacto?servicio=` links of the service cards carry the canonical `/contacto`, so Google may list them for a while and then fold them into it. Do not press "Validate fix" for either.
