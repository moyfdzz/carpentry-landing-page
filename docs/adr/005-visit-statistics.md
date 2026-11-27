# ADR-005 Visit statistics with Cloudflare Web Analytics

Status: Accepted
Date: 2026-11-26
Tickets: CLB-25

## Context

Cloudflare turns Web Analytics on by default for a proxied domain and adds its script to the HTML it serves. At launch the page policy blocked that script, which logged an error on every page, and the privacy notice said the site used no analytics. The owner wants to know how many people visit, including those who arrive from WhatsApp and social networks, which Search Console does not show.

## Decision

- Keep Web Analytics with its automatic setup: no script in the repository, nothing to install.
- Allow `https://static.cloudflareinsights.com` in `script-src`. The script reports to `/cdn-cgi/rum` on the site itself, which `connect-src 'self'` already allows.
- The privacy notice names the tool and what it collects, treats the measurement as a secondary purpose and says how to refuse it.

## Consequences

- Every visitor of the domain is measured unless their browser blocks the script, so the counts are partial.
- The script is Cloudflare's and changes without a pull request; the policy allows its host, not one file.
- It runs only on the custom domain: local builds and previews never load it, so the e2e test adds it by hand.
- Turning it off is a dashboard change (Web Analytics, Manage site), followed by removing the host from the policy and the text from the notice.
- Whether the law also asks for a visible notice when a visitor arrives is for the lawyer who reviews the notice.

## Rejected alternatives

- Turning it off: keeps the notice simpler, but leaves the owner without visit numbers.
- Another analytics service: a new provider, usually with cookies and a consent banner.
