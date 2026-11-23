---
description: Write the state of the day into CLAUDE.local.md so the next session can start with "continúa"
---

Rewrite `CLAUDE.local.md` (ignored by git) with the state of the project right now, so a new session can start from it. Keep the whole file **under 40 lines**: it is loaded in every session.

**Where to write it:** in the root of the main checkout (the folder that holds the `.git` directory: `git rev-parse --git-common-dir` without the trailing `.git`), never inside a worktree, because a worktree is deleted when its PR is done and the file would go with it. A session isolated in a worktree cannot write there, so first leave it with `ExitWorktree` (action `keep`: the branch and its PR stay, and the worktree is removed after the merge) and then write the file. Only one session runs `/handoff` at a time: it rewrites the whole file.

1. Look first: `git status --short`, `git branch --show-current`, `git log --oneline -5`, `gh pr list --repo moyfdzz/carpentry-landing-page`, and the ticket that is In Progress or In Review (`gh project item-list 2 --owner moyfdzz --limit 100 --format json`, the items whose status is In Progress or In Review; the issues are in `moyfdzz/carpentry-tickets`).
2. Write these sections, in English, short:
   - **Where we are:** branch, last commit on `main`, open PRs, the ticket In Progress or In Review and its status.
   - **Doing now:** the step we were in, and what the owner was last told or asked to do. If the owner has to do something by hand, say which step and what they had not answered yet.
   - **Next:** the next 1 to 3 things, in order, with the ticket numbers.
   - **Waiting for the owner:** decisions, as ticket numbers or one line each. Things to check in production do **not** go here: check that every merged feature has its line in the pinned ticket CLB-30, and add the missing ones there.
   - **Watch out:** only things that are true today and not in `docs/agent-notes.md` (a flaky check, an issue left open or closed by mistake, something unverified).
3. Leave out whatever is in `docs/agent-notes.md`, in `CLAUDE.md` or in the tickets. Point to a ticket instead of copying it.
4. **Never write a secret**: no key, token, connection string or email. Names only.
5. If this session taught a lesson that will still be true in a month, do **not** put it in `CLAUDE.local.md`: tell me, and propose the line for `docs/agent-notes.md` (a change to that file goes in a PR with a ticket).
6. If the memory folder of Claude Code has a note about the current state of the refactor (`refactor-state`), make it only a pointer to `CLAUDE.local.md` so the two never disagree.
7. Tell me, in Spanish and in two or three lines, what the next session will find, and remind me that I can start it with "continúa".
