---
description: Start work on a ticket (usage: /start-ticket CLB-N)
---

Start work on ticket $ARGUMENTS. Tickets are issues of the private repository `moyfdzz/carpentry-tickets`; the issue number is the number of the ticket (`CLB-14` is issue 14). Never copy the text of a ticket into this public repository.

1. Read the whole ticket (description, scope, done when, dependencies, comments): `gh issue view <N> --repo moyfdzz/carpentry-tickets --comments`. Check that the tickets it depends on are closed.
2. Read `git status -sb`. Cut a worktree from an up-to-date `main` with `EnterWorktree` (name it after the ticket), then rename the branch to the one in the ticket: `git branch -m <type>/CLB-N-<short-slug>`. Run `npm install` in it (a new worktree has no `node_modules`, and Husky is installed by that step).
3. Move the card to In Progress in the Project "Carpentry tickets" (number 2 of the owner). Get the ids with `gh project field-list 2 --owner moyfdzz --format json` (the field **Status** and its option In Progress), `gh project view 2 --owner moyfdzz --format json --jq .id` (the project id) and `gh project item-list 2 --owner moyfdzz --limit 100 --format json` (the item whose `content.number` is N), then `gh project item-edit --project-id <id> --id <item> --field-id <status field> --single-select-option-id <In Progress option>`.
4. Tell me your plan step by step, in Spanish and simple language, and list any decision you need from me with a recommendation for each. For a big change (more than about 8 files, or a decision that changes what is built) wait for my "sí" before changing files; for a small one, say the plan and go ahead.

For a code change, run `/code-review` yourself on the local branch before the first push and fix the valid findings; then, when the checks are green, commit, push and open the PR without asking (standing order). A ticket that changes CI needs the PR open to see its result: open it, then review. Do not change CI, DNS, secrets, hooks or permissions without asking me first, unless the ticket itself is that change. GitHub does not close the issue when the PR is merged: close it by hand after the merge ("ya hice merge"), and move its card to Done.
