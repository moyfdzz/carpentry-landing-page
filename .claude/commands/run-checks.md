---
description: Run every pre-commit check and report the result
---

Run the checks from the repo root, in this order, and stop at the first failure:

1. `npm run lint`
2. `npm run format:check`
3. `npm run check` (type check of `.astro` and JSDoc)
4. `npm test` (unit tests)
5. `npm run build`
6. `npm run test:e2e` (builds again and serves the production output; desktop and Pixel 7). On this machine run it with the installed Chrome: `PLAYWRIGHT_CHROMIUM_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" npm run test:e2e`. If port 4321 is busy, stop the other server first: the suite never reuses one.
7. If the branch changes how a page looks: compare it at 390, 768, 1024, 1440 and 1920 px (phone, tablet, laptop, desktop) against `main`, and report any difference.

Read the result lines of each log (the `passed` and `failed` lines and the exit code of the command itself, not of an `echo`). Report each step as passed, failed or not run (and why). For a failure, show the relevant error output and propose a fix, but do not apply it unless I ask.

When all pass, show `git status --short` and remind me to review `git diff --staged` before committing.
