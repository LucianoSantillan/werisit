# Issue tracker: Obsidian Kanban Board

Issues for this repo live as cards on the Obsidian Kanban board, not GitHub Issues.
Full rules are canonical in `.claude/BOARD_RULES.md` — this file points there, it does not restate it.

## Where

- Board: `C:\Users\elpepe\OneDrive\Documentos\Obsidian Vault\werisit\Kanban Board.md`
- Cards: `C:\Users\elpepe\OneDrive\Documentos\Obsidian Vault\werisit\Production Readiness Backlog\`

## Conventions (see BOARD_RULES.md for the full contract)

- A card is a Story; Epic/Task levels exist but never appear on the board.
- Every card carries a `kind/*` tag, a stable 4-letter uppercase ID, and the five-section body (Summary, Dependencies, Decisions, Verification, Out of Scope).
- Columns: `Backlog` → `Todo` → `In Progress` → `Done`.
- Never run `gh issue create` / `gh issue list` for this repo's issues — that targets a different system entirely.

## When a skill says "publish to the issue tracker"

Create or refine a Kanban card per `BOARD_RULES.md` (via the `refine-card` / `promote-card` skills), not a GitHub issue.

## When a skill says "fetch the relevant ticket"

Read the card file directly from the vault path above, or use the `pending-issues` skill's board report.

## PRs as a request surface

Off. Pull requests are not treated as items in the issue queue.
