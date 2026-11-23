# ADR-002 Tickets in a private GitHub repository

Status: Accepted
Date: 2026-11-23
Tickets: CLB-1

## Context

The owner's other projects track work in Linear (the holistic spa site) or in a private GitHub repository (SagaShelf, which moved off Linear). This refactor is split into 30 tickets, one branch and one PR each. The code repository is public, and tickets can hold findings that are not fixed yet, so they must not live next to the code.

## Decision

- Tickets are issues of the private repository `moyfdzz/carpentry-tickets`, titled `CLB-N: <title>`, with the issue number equal to N. A GitHub Project, "Carpentry tickets", has the field Status: Todo, In Progress, In Review, Done. Milestones M1 to M4 group them; labels give the type.
- New tickets use the issue form `.github/ISSUE_TEMPLATE/ticket.yml` of the tickets repository (Problem, Scope, Done when, Depends on, Branch, Agent notes).
- Branches are `type/CLB-N-slug`; commits and PR titles are Conventional Commits with the scope `CLB-N`, enforced by commitlint locally and by the PR title check in CI. Dependabot uses the scope `chore(CLB-5)`.
- The code repository never copies ticket text. A PR says `Ticket: CLB-N` and never uses close, closes or fixes next to a ticket number, because that would link and close an issue in another repository by accident; the owner closes the ticket by hand after the merge and moves its card to Done.
- The pinned ticket CLB-30 collects what the owner must check in production.

## Consequences

- The tracker is free, scriptable with `gh`, and private; the history of decisions stays in the code repository (`docs/refactor-plan.md`, ADRs).
- Closing a ticket and moving its card are manual steps in the flow (`docs/agent-notes.md`).
- `#N` in a PR refers to the code repository, so a ticket is always written `CLB-N`.

## Rejected alternatives

- **Issues in the code repository:** public, so unfixed findings would be visible, and `Closes #N` numbering would mix PRs and tickets.
- **Linear:** it works, but it adds a paid tool and the owner already moved another project off it.
- **No tracker, only the plan document:** no status per ticket and no place for acceptance criteria.
