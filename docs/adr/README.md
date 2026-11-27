# Architecture decision records

Each file records one decision: what was decided, why, and what was rejected. They are short on purpose. When a decision changes, write a new record that replaces the old one and mark the old one as `Superseded`, instead of editing history.

| ADR                                   | Decision                                            | Status   |
| ------------------------------------- | --------------------------------------------------- | -------- |
| [001](001-astro-cloudflare.md)        | Astro static site on Cloudflare Workers             | Accepted |
| [002](002-tickets-github-issues.md)   | Tickets in a private GitHub repository              | Accepted |
| [003](003-inline-svg-icons.md)        | Icons as inline SVG components                      | Accepted |
| [004](004-content-security-policy.md) | Content Security Policy as a meta tag plus a header | Accepted |
| [005](005-visit-statistics.md)        | Visit statistics with Cloudflare Web Analytics      | Accepted |

How the pieces fit together is in [../architecture.md](../architecture.md). How an agent works on a ticket is in [../agent-notes.md](../agent-notes.md).

## Format

```
# ADR-NNN Title

Status: Accepted | Superseded by ADR-NNN
Date: YYYY-MM-DD
Tickets: CLB-N

## Context
## Decision
## Consequences
## Rejected alternatives
```
