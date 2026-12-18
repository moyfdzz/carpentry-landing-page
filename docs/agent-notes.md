# Notes for coding agents

What does not change from one session to the next. Read this before writing code.

- **The state of the day** is not here: it is in the `refactor-state` memory note of Claude Code (outside the repository, rewritten by `/handoff`; read it before saying where things stand) and in the ticket In Progress or In Review. `CLAUDE.local.md` never holds it (CLB-33).
- **What the owner still has to check in production** is the pinned ticket CLB-30 of `moyfdzz/carpentry-tickets`.
- The plan, the owner's decisions and the index of tickets are in [refactor-plan.md](refactor-plan.md). How to contribute is in [../CONTRIBUTING.md](../CONTRIBUTING.md). Public project facts and commands are in [../CLAUDE.md](../CLAUDE.md).

Personal rules (attribution, secrets, confirmations) are in the owner's user-level `CLAUDE.md` and apply here too.

## The owner

The owner speaks Spanish: reply in Spanish, in simple language, and keep code, commits, PRs, technical docs and tickets in English. The site copy, `docs/ai-images.md` and `docs/brand.md` are in Spanish (the owner uses both guides). The owner is not a shell expert: give exact copy-paste steps for **Windows PowerShell**, say what the result should look like, and give **one step at a time**. The owner is in Mexico (check `date` before writing a date).

## Decided with the owner (do not reopen)

- Hosting on **Cloudflare Workers** (Workers Builds). The site is **`https://www.carpinterialagosdelbosque.com`** (2026-11-26, CLB-25): `www` is the main address and `contacto@` forwards to the owner, who can also send as it from Gmail through Resend (2026-12-14). The dashboard settings are in [deploy.md](deploy.md). HSTS stays without `includeSubDomains` or `preload`. The old Vercel project was deleted by the owner on 2026-11-26.
- **Visit statistics: Cloudflare Web Analytics stays on** (2026-11-26, [ADR-005](adr/005-visit-statistics.md)). It is the only tracking tool; the privacy notice describes it.
- The site is in **Spanish only**, with the copy centralized so English can be added later.
- Photorealistic AI images made with Gemini; the prompts and licence notes live in `docs/ai-images.md`.
- Palette: **one brand hue, walnut brown, plus cream and beige** (no green and no copper on screen; decided 2026-11-23 after trying five variants, in the style of masajesrelaxmty.com; one exception, 2026-11-24: the floating WhatsApp button is WhatsApp green, `--color-whatsapp`, and nothing else uses it; and the footer Facebook and Instagram logos keep their own colors, CLB-13), fonts **Fraunces** (headings, logo) and **Inter** (body), a new logo and a social media kit.
- **Squash merge only**, done by the owner; the PR title becomes the commit message; branches are deleted after the merge (repository settings, 2026-11-23).
- The code repository is **public**. Anything committed is public: no secrets, no private notes.
- Every visual change is checked at **390, 768, 1024, 1440 and 1920 px** (phone, tablet, laptop, desktop).
- **No scroll animations** (2026-11-25, CLB-23): sections show at once. Do not bring back a fade-in or a library for it.
- The Web3Forms key is public by design (it ships in the page bundle) but the old one is in the history; since CLB-15 it is only read from `PUBLIC_WEB3FORMS_ACCESS_KEY` (`.env` locally, a build variable in Cloudflare), and the owner rotates the old one at that point. Never write a key in the code, tests or docs. Without it the form offers WhatsApp instead of sending.
- **The privacy notice** (`/aviso-de-privacidad`, CLB-21) follows the LFPDPPP of 20 March 2025 (articles 15 and 16) and the Lineamientos del Aviso de Privacidad; the owner wants it as complete as the law allows. The person responsible, the full address and the date live in `site.privacy`; the texts in `es.privacy`. Above the form's send button there is only the line "Al enviar, aceptas nuestro aviso de privacidad", with the link: the owner chose this on 2026-11-25, as most sites do, over the stricter simplified notice of article 16, II and over a consent box. Sending with the notice at hand is tacit consent (article 7), valid because the form asks for no sensitive, financial or patrimonial data; a form that starts asking for such data needs express consent (a box) again. The name and the address appear only on the full notice. A new kind of data, a new purpose, a new provider or a new tracking tool (analytics, cookies) changes the notice and its date in the same PR.

## The flow of a ticket

1. **Branch.** One ticket per branch, cut from an up-to-date `main` in a worktree (`/start-ticket CLB-N`), named `type/CLB-N-slug` as the ticket says. Tickets are issues of the private `moyfdzz/carpentry-tickets`, titled `CLB-N: ...`, with the issue number equal to N. The Project "Carpentry tickets" is number 2 of the owner; its field **Status** has Todo, In Progress, In Review and Done.
2. **Plan.** Say the plan and the decisions you need, with a recommendation for each. **A plan first for a big change even when the owner says "empieza"**: more than about 8 files, or a decision that changes what is built; wait for "sí". If the plan changes the scope of the ticket, say so, get the owner's OK and leave a comment on the ticket.
3. **Build and check** (next section). Report faithfully what was verified and what was not.
4. **Review before the push.** For a change to code, run `/code-review` yourself on the local branch before the first push (medium unless the owner asks for another level; `max` and `ultra` only when asked), check each finding against the code, fix the valid ones, run the checks again, and say in the PR which findings were left and why. So the PR opens once, already reviewed, and a finding is never public before it is fixed. Docs only: no review. **Exception:** a change to CI or a workflow only shows its result in a PR, so open the PR first and review while the checks run. Do not open follow-up tickets for findings of the same PR.
5. **Lessons.** If the work taught something that will still be true in a month, add it to this file **before** `gh pr create`. No filler.
6. **Commit, push and open the PR without asking** (standing order, 2026-11-23) when the checks are green. Use `.github/pull_request_template.md` (Summary with `Ticket: CLB-N`, Changes, Verification, "Not run, and why", README, Notes for the reviewer). Keep the README and `docs/refactor-plan.md` (the index) current in the same PR. The title is Conventional Commits with the scope `CLB-N`. **Merge, deploys, Cloudflare and DNS, CI and secrets, and permissions or hooks still need the owner**, except when the ticket itself is that change.
7. **Watch the CI.** The workflows only run on a PR. After `gh pr create` use a `Monitor` with an `until` loop on `gh pr checks <n>`; there are no checks for a few seconds, so wait for the first job name before waiting for the rest. Do not re-run a job to hide a failure: read its log.
8. **Merge** is the owner's ("ya hice merge"). Then: close the ticket by hand (`gh issue close <N> --repo moyfdzz/carpentry-tickets --reason completed`), move its card to Done, remove the worktree (`ExitWorktree`), and `git pull --ff-only` in the main checkout, then `npm ci` there if the pull changed `package-lock.json`. **Add the checks of the feature to CLB-30** (what the owner should try in production) instead of only writing them in the chat.
9. **One session per PR.** After the merge run `/handoff`, and start the next one in a new session ("continúa"). A long session carries the noise of old work and costs much more.

Never write "close", "closes" or "fixes" next to a ticket number: the issue is closed by hand. Create a ticket only when the owner asks or agrees, after `gh issue list --repo moyfdzz/carpentry-tickets --state all --search "<words>"` for a duplicate. Never copy a ticket's text into this repository, a PR or a commit: it is private because it can hold findings that are not fixed yet.

## Checks before each commit

- `/run-checks`: `npm run lint`, `format:check`, `check`, `test`, `build` and `test:e2e`. A hook of `.claude/settings.json` formats each file that Write or Edit touches; a file changed by a script or a shell command still needs `npx prettier --write`.
- Before `npm run test:e2e`, stop any preview server you started (`npx astro preview stop`): Astro refuses to start a second preview, so the suite fails before running any test.
- The e2e build uses a fake Web3Forms key (`playwright.config.js`) and `contact-form.spec.js` answers every request to Web3Forms itself: no test may send a real message.
- Lighthouse (a change that can affect speed or layout): `npm run build`, then `npm run test:lighthouse`. It starts `scripts/serve-dist.mjs` on port 4322 and writes the reports to `.lighthouseci/reports/`. Never loosen a budget of `lighthouserc.json` (a lower score or a higher maximum) without the owner. The home JavaScript budget only counts script files: inline scripts count as part of the page. A new page is added to its `url` list.
- Run the e2e suite with the installed Chrome: `PLAYWRIGHT_CHROMIUM_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" npm run test:e2e`. It always builds and serves a fresh build on port 4321 and never reuses a server: stop a leftover one first.
- A change to how a page looks: compare it with `main` at the five widths. A pixel diff of full-page screenshots (Playwright with the installed Chrome, reduced motion) catches what the eye misses: the port of CLB-2 lost a space between "by" and a link, and the order of two stylesheets changed the height of a section.
- Stage named files (`git add -A -- <named paths>`, never `git add .`), read `git diff --staged` for secrets, commit, then check `git status --short` and `git log --oneline -1`. Husky runs lint-staged and commitlint: never `--no-verify`. The scope must be `CLB-N`, and the header and every line of the body at most 100 characters; if the hook rejects the message, nothing was committed: fix it with a new commit, never a force-push.
- Check `git branch --show-current` before each commit.

## Reporting

Say what was verified, what was not and why, and never claim something works that was not tried. Do not write a number you did not count. Mocked tests only prove the code against the fixtures you wrote: say so. Do not state a cause you did not verify (a comment about "known contrast failures" was written before axe was ever asked). GitHub Actions stay pinned to a full commit SHA, ESLint stays on v9, and the stack is not replaced. Code reads like the code around it, and comments say why in plain English.

## Traps of the tools on this machine

- **Worktrees.** This project works in worktrees (`EnterWorktree`, one per ticket). The Bash tool there refuses compound commands that mention `git` (even `git` inside an API path such as `repos/x/git/ref`): one plain command per call, a script file for anything longer, and Write or Edit for files. A new worktree has no `node_modules`: `npm install` (it also installs Husky). A worktree is removed with `ExitWorktree`. A background session cannot edit any file of the main checkout (the guard refuses, ignored files too), which is why the state of the day lives in a memory note (see `/handoff`). Do not switch the guard off (`worktree.bgIsolation`) to get around it: the owner chose to keep it (2026-11-26).
- **Long commands.** A command with several heredocs, quotes or accents can fail and run nothing: write scripts and long texts with the Write tool into the job's temporary folder and run them with `node`; use `--body-file` with a literal path for PR bodies. Never chain `sleep`: use `Monitor` with an `until` loop to wait.
- **Never write a regular expression inside `node -e` or a shell command**: the backslashes disappear (`\b`, `\(`, `\s`) and the code still runs, wrongly. Write the file with the Write tool.
- **In tests, never strip `<script>`, `<style>` or comments with a regular expression**: CodeQL fails the PR (it reads it as an incomplete HTML sanitizer). Cut them with `indexOf`.
- **The no-text-in-markup guard** (`es.test.js`) only skips expression heads like `{x && (`; nested ternaries and conditionals that follow a closing `)}` read as text and fail. Render optional blocks by mapping over arrays of zero or one item, as `PrivacyNotice.astro` does.
- **Content Security Policy:** the page policy is a `<meta>` tag that Astro writes from `security.csp` in `astro.config.mjs`, with the hashes of its inline scripts and styles; `public/_headers` adds `frame-ancestors` and the other headers. A new outside service the browser calls (an API, an embed, a font) goes in `security.csp.directives` (`connect-src`, `frame-src`…) and, for `img-src`, `font-src`, `connect-src` or `manifest-src`, in the header of `public/_headers` too, or the browser blocks it ([ADR-004](adr/004-content-security-policy.md)). Never add `'unsafe-inline'`: Astro hashes its inline scripts by itself, and inline `style=""` attributes are blocked (set styles through `element.style`). `security-headers.spec.js` fails on any violation.
- **The live domain is not the preview:** a proxied Cloudflare domain can change the HTML (it added the analytics script, which the CSP blocked). Open the live pages in a browser and read the console after a launch or a dashboard change.
- **axe and transitions:** axe measures colors halfway through a transition (false contrast failures). Emulate reduced motion and wait until `document.getAnimations()` has nothing finite left, as `a11y.spec.js` does.
- **A new browser test must fail without its fix:** one passed on `main` because it looked for an attribute that only the new markup had. Run new specs against a copy of `main` (`git archive` into the job's temporary folder, then `npm ci`).
- **The `node_modules` of the main checkout goes stale:** tickets run in worktrees with their own `node_modules`, so a pull in the main checkout never refreshes it. On 2026-12-01 it lacked `@astrojs/sitemap` (added by CLB-18), and `check`, `test`, `build` and `test:e2e` failed on a clean `main` with "Cannot find module". That error for a package listed in `package.json` means run `npm ci`, not fix the code.
- **simple-icons SVGs keep their `<title>`**, so a check of the page title uses `head > title`.
- **The header row is tight from 1024 to 1279 px:** check anything added to it at those widths.
- **A grid or flex column grows to fit a long word** (the email of the domain pushed footer columns off screen), and the sideways-scroll checks did not see it. Compare the boxes with the screen, as `contact-links.spec.js` does.
- **A lazy image has no size until it loads:** a test of where it sits loads it first (`image.loading = "eager"`, `await image.decode()`), or it passes on an empty box. Full-page screenshots miss it too.
- **Ask DNS for a new name only once it exists:** a lookup before that is remembered as "not found" for a while on this machine. Test with `curl --resolve` meanwhile.
- **Other agents test on this machine too** (owner, 2026-11-26). If port 4321 is taken, look whose process it is and wait; never stop another project's. If e2e tests fail by timeout, run `npm run test:e2e -- --workers=2` and report both runs.
- **Two `astro preview` servers collide** on the inspector port 9229, even on different ports: run one at a time.
- **securityheaders.com:** paste only the site address in the scan box. Pasting a full `securityheaders.com/?q=…` link scans securityheaders.com itself and shows its A+, not ours.
- **`ExitWorktree` after a squash merge** refuses because the branch commit is not on `main`. Check with `git diff --stat HEAD <merge commit>` that nothing differs, then remove with `discard_changes`.
- Git Bash turns an argument that starts with `/` into a Windows path (`/index.html` became `C:/Program Files/Git/index.html`): pass paths without the leading slash or set `MSYS_NO_PATHCONV=1`.
- **A Python `http.server` locks its working folder on Windows**, so a rebuild of `dist/` fails with `EPERM`: serve a copy of the folder, and stop only the processes you started (find them by port with `Get-NetTCPConnection -LocalPort <port>`), never every `python`.
- **Stopping a background `npm run preview` leaves its `astro preview` child alive**: it keeps the port and keeps serving the old build (after a rebuild the pages load with no CSS, because the asset names changed). Stop the process that listens on the port (`Get-NetTCPConnection -LocalPort <port>`), then start the preview again.
- **`wrangler dev` works offline** and is the way to check `_redirects` and headers as Cloudflare serves them; `astro preview` also applies them.
- **Windows PowerShell 5.1** corrupts accents when it reads a file with `Get-Content -Raw` and writes it back, and corrupts binary data piped to a native command: edit files with the Edit tool. The owner's PowerShell may block `npm.ps1`: use `npm.cmd`.
- **Python on Windows:** when Python edits a repo file, open it with `newline=''` (or use the Edit tool): text mode rewrites every LF as CRLF and the diff shows the whole file as changed.
- **Never undo an experiment with `git checkout -- <file>` or `git restore` on a file with uncommitted work**: it throws the work away. The project settings ask the owner before either runs; copy the file aside before the experiment.
- **The permission classifier** blocks broad destructive commands (for example stopping every `python`); stop exactly what you started. History rewrites and force-pushes are never done without the owner: tell them what to type with the `!` prefix.
- Do not edit a file by line number after another edit added lines to it: match on text. Prettier realigns Markdown tables, so a `sed` on a table row must match the new spacing.
- The Bash tool has no `jq`: filter JSON with `gh ... --jq`.
- **Memory of Claude Code** lives under `~/.claude/projects/<the project folder with dashes>/memory/`; copy the folder name from an existing path, a wrong dash creates a stray folder.
- **Workers Builds fails right at the start** naming the build token: not a code problem. The owner picks or creates a token in the Worker, Settings, Build, API token, then retries the build.

## CI and deploys

- **Lighthouse** runs on pull requests only (and by hand), with the Chrome of the runner, and is not a required check (owner, 2026-11-26): read its result before saying a PR is green. Its reports are the `lighthouse-reports` artifact. One run on a CI machine can be much slower than the others (a first home run scored 78 for performance on 2026-11-26, the next two 100): keep three runs and the median.
- The workflows run on pull requests and on `main`: Quality checks, End-to-end tests, PR title (its own workflow so it re-runs when the title is edited), and Security (gitleaks, CodeQL, dependency review, weekly). Dependency review needs the **Dependency graph** enabled in the repository settings.
- The ruleset `main` (created 2026-11-26; until then the branch had no protection) asks for a pull request, squash merge only, and the checks **Quality checks**, **End-to-end tests** and **PR title**, and blocks force pushes and deletion. Lighthouse is not required (owner).
- `robots.txt` blocks the crawlers that train AI models (list in `src/utils/robots.js`) and never search engines or AI answer crawlers (CLB-18). `/.well-known/security.txt` expires 360 days after the build that wrote it: if nothing is deployed for about eleven months, redeploy `main` so it does not go stale.
- **The e2e run installs its own Chromium** in CI (`npx playwright install --with-deps chromium`); the local `PLAYWRIGHT_CHROMIUM_PATH` is never set there.
- Dependabot PR titles use the scope `chore(CLB-5)` so they pass commitlint; confirm the first one stays under 100 characters.
- Deploys are Cloudflare Workers Builds from `main` (from CLB-7). Changing the Worker connection, DNS, variables or secrets is the owner's.
