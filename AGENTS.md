<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project rules

Read `CLAUDE.md` first. It is the source of truth. The rules that matter most:

- **Rule 1: this is a prototype.** Build only what is needed to make it work. No massive complexity. This rule wins over any other that conflicts.
- Tests are required. Playwright e2e specs in `tests/e2e/` validate every page and user flow (`pnpm test:e2e`). A UI change is not done until its spec passes.
- You may add test data to the dev database (never production), prefixed `e2e-`. Record every batch in `docs/test-data.md`, and update the entry when you remove the data.
