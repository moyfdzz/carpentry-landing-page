# ADR-004 Content Security Policy as a meta tag plus a header

Status: Accepted
Date: 2026-11-25
Tickets: CLB-22

## Context

The site had no security headers. Astro writes a few inline scripts and styles of its own (the carousel script, the bootstrap of the React island and its `display: contents` style), so a strict policy must allow them by hash. Astro's `security.csp` computes those hashes on every build, but for a static site it can only output them as a `<meta http-equiv="content-security-policy">` tag: the Cloudflare adapter cannot turn them into headers. A `<meta>` policy cannot carry `frame-ancestors`, and it covers only what comes after it in the page.

## Decision

- `security.csp` in `astro.config.mjs` writes the page policy: `default-src 'self'`, images, fonts and the manifest from the site itself, `connect-src` for the site and `https://api.web3forms.com` (the contact form), `object-src 'none'`, `base-uri` and `form-action` limited to the site, and `script-src`/`style-src` with the hashes of Astro's inline code. No `'unsafe-inline'` and no `'unsafe-eval'`.
- `public/_headers` sends, for every response: a second CSP with `frame-ancestors 'none'` and the fetch rules that do not touch scripts or styles (so tags before the `<meta>`, and responses without it, are covered too), HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` and a `Permissions-Policy` that turns off device features the site does not use. Browsers enforce both policies.
- The header policy has no `default-src`, `script-src` or `style-src`: without the hashes, those would block Astro's inline code.
- HSTS has no `includeSubDomains` or `preload`; `preload` is hard to undo. With the domain in place the owner kept it that way for now (2026-11-26, CLB-25).
- Markdown syntax highlighting (Shiki) is off: the site has no code blocks, and Shiki's inline styles break the policy.
- `tests/e2e/security-headers.spec.js` checks the headers, rejects `'unsafe-inline'` in the page policy, fails on any CSP violation of each page, and sends the contact form to make sure Web3Forms stays allowed.
- **A page can allow more than the site-wide policy** (2026-12-31, CLB-49). The captcha of the contact form needs hCaptcha's origins (`https://hcaptcha.com` and `https://*.hcaptcha.com`, the two its documentation asks for, in `script-src`, `frame-src`, `style-src` and `connect-src`). `src/pages/contacto.astro` adds them to its own `<meta>` policy with `Astro.csp`; every other page keeps the policy above, without them, and a test checks both. The header of `public/_headers` cannot vary by page, so its `connect-src` names hCaptcha for every response; on the other pages the `<meta>` policy still refuses it, because browsers enforce both.

## Consequences

- Hashes follow the code on every build; nobody maintains them by hand.
- A new outside service the browser calls (an API, an embed, a font, analytics) must be added to `security.csp.directives`, and to the header if it is a fetch rule there, or it is blocked; the e2e test reports it.
- Inline `style=""` attributes and `setAttribute("style", …)` are blocked; scripts set styles through `element.style` (ScrollReveal already does).
- The policy is split in two places; `docs/architecture.md` and `docs/agent-notes.md` say where each part lives.

## Rejected alternatives

- One header policy with `'unsafe-inline'` for scripts: simple, but it removes most of the protection against injected scripts.
- An integration that hashes the built HTML and writes the hashes into `_headers`: one full policy in a header, but custom build code to maintain, which Astro's own option already covers.
- Moving the inline scripts to files: Astro decides what it inlines (the island bootstrap), so it cannot be done for all of them.
