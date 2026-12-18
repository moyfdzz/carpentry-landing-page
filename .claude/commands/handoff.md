---
description: Write the state of the day into the refactor-state memory note so the next session can start with "continúa"
---

Rewrite the memory note `refactor-state` of Claude Code with the state of the project right now, so a new session can start from it. Keep the whole note **under 40 lines**.

**Where to write it:** `refactor-state.md` in this project's memory folder (see "Memory of Claude Code" in `docs/agent-notes.md`). It lives outside the repository and is shared by the main checkout and its worktrees, so interactive and background sessions both write it. Keep its frontmatter (`name: refactor-state`, type `project`, a `description` with the date and the last ticket) and its line in `MEMORY.md`; create them if they are missing. **`CLAUDE.local.md` never holds the state** (a background session cannot edit it): at most one line there points to the note. If you find state in it, replace it with that line, or, from a background session, tell the owner. Only one session runs `/handoff` at a time: it rewrites the whole state.

1. Look first: `git status --short`, `git branch --show-current`, `git log --oneline -5`, `gh pr list --repo moyfdzz/carpentry-landing-page`, and the ticket that is In Progress or In Review (`gh project item-list 2 --owner moyfdzz --limit 100 --format json`, the items whose status is In Progress or In Review; the issues are in `moyfdzz/carpentry-tickets`).
2. Write these sections, in English, short:
   - **Where we are:** branch, last commit on `main`, open PRs, the ticket In Progress or In Review and its status.
   - **Doing now:** the step we were in, and what the owner was last told or asked to do. If the owner has to do something by hand, say which step and what they had not answered yet.
   - **Next:** the next 1 to 3 things, in order, with the ticket numbers.
   - **Waiting for the owner:** decisions, as ticket numbers or one line each. Things to check in production do **not** go here: check that every merged feature has its line in the pinned ticket CLB-30, and add the missing ones there.
   - **Watch out:** only things that are true today and not in `docs/agent-notes.md` (a flaky check, an issue left open or closed by mistake, something unverified).
3. Leave out whatever is in `docs/agent-notes.md`, in `CLAUDE.md` or in the tickets. Point to a ticket instead of copying it.
4. **Never write a secret**: no key, token, connection string or email. Names only.
5. If this session taught a lesson that will still be true in a month, it belongs in `docs/agent-notes.md`, not in the note: tell me, and propose the line (a change to that file goes in a PR with a ticket). Until that PR is opened, keep it in the note as one line marked "pending for the next PR".
6. The state lives in one place only, this note. Other notes and files point to it and never copy it.
7. Tell me, in Spanish and in two or three lines, what the next session will find, and remind me that I can start it with "continúa".
