# Contributing

How changes get from an idea to production on this project. Every change follows the same flow, so `main` is always ready to deploy. The full plan is in [docs/refactor-plan.md](docs/refactor-plan.md).

## Flow

1. **Pick a ticket** in the private tracker [`moyfdzz/carpentry-tickets`](https://github.com/moyfdzz/carpentry-tickets). Titles look like `CLB-14: Services catalog`, and the issue number equals the ticket number. Every change has a ticket.
2. **Branch from an up-to-date `main`**, named `type/CLB-N-short-slug`:
   - `feature/` new functionality, `fix/` bug fixes, `chore/` tooling and setup, `docs/` documentation, `content/` copy and images, `ci/` workflows
   - example: `feature/CLB-14-services-catalog`
3. **Commit** with [Conventional Commits](https://www.conventionalcommits.org). The scope is the ticket code and is required:
   - `feat(CLB-14): add service cards`
   - `fix(CLB-15): validate the phone number`
   - Husky checks your message (a commit without a `CLB-N` scope is rejected), looks for secrets in what you staged with gitleaks (see "Secrets and personal data") and runs ESLint and Prettier on the files you commit.
4. **Open a pull request** into `main`, using the template. The PR title must also follow Conventional Commits with the ticket scope, because it becomes the commit message when the PR is squash-merged. Write `Ticket: CLB-N` in the summary, and never write close, closes or fixes next to a ticket number: the ticket is closed by hand after the merge.
5. **Wait for the checks.** GitHub Actions runs lint, formatting, type check, unit tests, build, end-to-end tests, Lighthouse, the PR title check and the security checks. Check visual changes on a phone, a tablet, a laptop and a desktop (390, 768, 1024, 1440 and 1920 px).
6. **Squash and merge** once everything is green (only the owner merges). The branch is deleted afterwards. Then close the ticket and move it to Done.
7. **Production deploys automatically** from `main` through Cloudflare Workers Builds (from CLB-7).

## Working locally

Requirements: Node.js 22.23.4 or newer (see `.nvmrc`).

```bash
npm ci
npm run dev
```

Before you push, run the same checks as CI:

```bash
npm run lint
npm run format:check
npm run check
npm test
npm run test:e2e   # first time: npx playwright install chromium
```

`npm run lint:fix` and `npm run format` fix most problems automatically.

If the change can affect speed or layout, also run `npm run build` and then `npm run test:lighthouse` (it needs Chrome). The budgets are in `lighthouserc.json`; a change that breaks one is fixed, and a budget is only loosened (a lower score or a higher maximum) with the owner's OK. The weight limits of each page (`resource-summary:*:size`, in bytes as downloaded) are in the same file, one block per page: when a page must get heavier, for example with a real photo, the owner approves the new number in that PR.

## Code standards

- JavaScript with JSDoc. Every exported function and component has a description, `@param` and `@returns`; data shapes use `@typedef`. ESLint enforces this.
- Add or update tests with the change. Unit tests sit next to the code (`*.test.js`); browser tests live in `tests/e2e/`.
- Keep pages accessible and usable on a phone.
- Code, commits, PRs, tickets and technical docs are written in English; the site copy is in Spanish.

## Secrets and personal data

- Never commit secrets, tokens, keys or personal data. Read settings from environment variables and add only the **names** to `.env.example`.
- `.env` files are ignored by Git. Real values are set in Cloudflare (Workers & Pages, the Worker, Settings, Build, Variables and secrets).
- If you find a secret in the repository, stop, tell the owner, and rotate the credential first. Deleting it in a new commit does not remove it from the history.
- The repository is public, so anything committed is public. [gitleaks](https://github.com/gitleaks/gitleaks) looks for secrets twice, with the rules of `.gitleaks.toml`: the pre-commit hook reads what you staged and refuses the commit if it finds one, and the Security workflow reads every commit of the pull request.
- **Install gitleaks once**, or the hook refuses every commit and says so. On Windows: `winget install Gitleaks.Gitleaks`, then open a new terminal and check with `gitleaks version`. On macOS: `brew install gitleaks`.
- If the hook stops a commit, take the value out of the file and stage it again. If the finding is not a secret (a made-up value in a test), change the value so it does not look like one. Only a value that is public on purpose gets a line in `.gitleaksignore`, with the owner's OK: never turn a rule off, allow a whole path or skip the hook with `--no-verify`.

## Dependencies

Dependabot opens weekly pull requests for npm packages and GitHub Actions. Minor and patch updates are grouped into one PR per ecosystem; major updates come as individual PRs. Their titles use the scope `chore(CLB-5)` so they pass the PR title check. Review them like any other PR. ESLint stays on major version 9 until the React and accessibility plugins support ESLint 10.

Every GitHub Action is pinned to a full commit SHA with its version in a comment. Dependabot keeps both up to date; never replace a SHA with a tag.

## Repository settings (owner only)

These are set once in GitHub (Settings, Rules, Rulesets, for `main`; in place since 2026-11-26, with Lighthouse not required):

- Require a pull request before merging (0 required approvals is fine for a solo project)
- Require status checks to pass: **Quality checks**, **End-to-end tests**, **PR title**, **Secrets (gitleaks)**, **CodeQL (JS/TS)**, **Dependency review**
- Block force pushes and branch deletion
- Allow squash merging only, and automatically delete head branches after merge (already set in Settings, General)
