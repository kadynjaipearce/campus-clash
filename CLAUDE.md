# CLAUDE.md

RedReports. Stack: Next.js 16, React 19, Tailwind 4, Supabase (Postgres, `@supabase/server`, `@supabase/ssr`), Prisma 7, zod 4, oxlint, pnpm.

## Working rules

- **Rule 1: this is a prototype.** Build only what is needed to make it work. No massive complexity, no scaling, caching or hardening work, no abstractions for later. If two designs work, pick the smaller one. Anything below that conflicts with this rule loses to this rule.
- Think before coding. State assumptions, and if a request has several readings, say so instead of picking silently.
- Simplest code that solves it. No unrequested features, no single-use abstractions, no handling of impossible cases.
- Surgical changes. Touch only what the request needs, match existing style, remove only orphans you created.
- Ask before adding a dependency, service, env var, route or schema change.
- Done means you ran it. Run `pnpm lint`, `pnpm typecheck`, `pnpm build`. Say "unverified" for anything not run.
- Next.js 16 has breaking changes. Read `node_modules/next/dist/docs/` before writing Next code, and fetch current docs (Context7) for any library question.

## Building

- pnpm only. Path alias `@/*` is `src/*`.
- Read env only through `src/lib/secrets.ts` (zod-validated), never `process.env`. New vars go in the schema and `.env.example`.
- Prisma client comes from `src/lib/prisma.ts` only. Generated client is in `src/generated/prisma` (gitignored).
- Schema change: edit `schema.prisma`, run `pnpm db:migrate --name <name>`, commit schema and migration together.
- Queries take their scope (user/org id) as an argument and filter by it. Select only needed fields. No query in a loop, use `Promise.all` for independent ones. Lists use `_count`, not nested relation lists.
- Writes touching more than one row use one `$transaction`, safe to run twice. Email, SMS and other outside calls go after commit, never inside.
- Validate external input with zod once, at the edge (actions, route handlers, webhooks). Trust typed values inside.
- Server actions and their zod schemas sit beside the route (`actions.ts`, `schemas.ts`). Route handlers are for webhooks and integrations.
- Auth: there is none yet. If it is needed, use Supabase Auth through `@supabase/server` and `@supabase/ssr`. Decide access on the server, never trust ids or roles from the client, and scope queries by the session user id.
- Keep business rules in plain functions that import neither Next nor Prisma.
- Escape `%` and `_` in user text used in `contains` searches.
- UI: shadcn/ui (base-nova style, Tailwind 4) is set up. Reuse components in `src/components/ui/` before writing one. Add more with `pnpm dlx shadcn@latest add <name>`, then check the diff: the CLI has generated a bogus `import { cn } from "cn"` (and installed the `cn` npm package). `cn` lives in `@/lib/utils` (clsx + tailwind-merge), so fix the import and remove that package. Shared non-ui pieces go in `src/components/`. Use `sonner` (`toast`) for feedback and `lucide-react` for icons.
- UI motion: Animate `transform`/`opacity` only, never `transition-all`. Changes of tab, view or filter update the control immediately and show a skeleton (`loading.tsx` for first visit). No `100vh`, touch targets at least 44px.
- Leave unfinished work as `// TODO(feature): what is left`.

## Testing

- Vitest runs tests with `pnpm test` (`pnpm test:watch` while developing). Tests live in `tests/<area>/`, not in `src/`. They assert exact behaviour, a bug fix starts with a failing test, and tests are never deleted or weakened to pass.
- Database tests use a real Postgres, not mocked Prisma.
- Every server action and route gets tests for the happy path and invalid input (plus signed out, missing permission and another user's id once auth exists).
- Playwright e2e tests are required and are how UI is validated. Every page and user flow gets a spec in `tests/e2e/` that drives the real app in a browser and checks it renders and works. A UI change is not done until its e2e spec passes. Run with `pnpm test:e2e`. Playwright is approved as a dependency for this purpose (add `@playwright/test`, the script, and `playwright.config.ts` if missing).

### Test data in the database

- You may write test data to the dev database (local Supabase stack or a dev project, never production) so e2e tests and manual checks have something to work with.
- Prefix every test row so it is easy to find, for example names starting with `e2e-`.
- Keep a ledger in `docs/test-data.md`. For each batch record: date, what was added (tables, row count, how to spot it), and whether it is still there or was removed (and how). Update the entry when you remove data.
- Remove test data when its test or check is finished, unless it is needed for later runs. Anything left in place must be listed in the ledger as present.

## Design

- Keep the dashboard light with a white background and black text. Use brand red (`#DC2626`) for accents and darker red (`#B91C1C`) with white text for primary buttons. Keep colors in CSS variables in `src/app/globals.css`.
- Use Inter for all text (Geist Mono for code). Clean SaaS look: pill nav, rounded cards with a light border, no display or outlined fonts. Keep text sentence case.
- Do not copy the pack's button, panel or hard-shadow styling (`docs/participant-pack.css` is reference only). Use the shadcn/ui components as they are, themed by the tokens.
- Use white text on the darker primary red only. Check reflow at 320px, keep keyboard focus visible, and honor reduced motion.

## Git

- This is the team's shared repo. Check the working tree and run `git pull --ff-only origin main` on `main` before each work session. Preserve teammates' changes and stop if the pull cannot fast-forward.
- Keep feature commits small. Once the feature checks and Husky pre-commit hook pass, push the finished feature to `main`. If the remote has moved, sync and rerun checks before pushing. Never force-push.
- Husky runs `pnpm lint`, `pnpm typecheck`, and `pnpm test` on every commit. There is no CI. Fix failures instead of bypassing the hook with `--no-verify`.
- Conventional Commits, `type(scope): summary`, 72 characters max. Never commit `.env*` or secrets.
- No em or en dashes in comments, docs or commit messages.

## Skills

Skills live in `.claude/skills/`. Use them, do not improvise what one already covers.

**Default stance: ponytail (full).** Treat every coding task as ponytail: the smallest complete change, reuse what exists, no unrequested abstraction, end the reply with what you skipped or did not check. Mark a deliberate shortcut as `// shortcut: <limit>, <when to upgrade>`. Switch with `/ponytail lite|full|ultra`.

| Situation | Use |
| --- | --- |
| Review a change | `ponytail-review` |
| Audit the whole repo, find what to delete | `ponytail-audit` |
| List deferred shortcuts | `ponytail-debt` |
| Non-trivial task, long or unattended work, "work like poteto" | `poteto-mode` (user-invoked). Restate the goal and smallest change first, name the principles that shaped decisions, and read each `principle-*` skill before citing it |
| Unsure which skill fits | `poteto-help` |
| Adding a server action or route | `add-server-action` |
| Adding a query or changing the schema | `add-db-query` |
| Writing or fixing tests | `tdd`, `principle-test-behavior-not-implementation` |
| Types and signatures | `typescript-best-practices`, `principle-type-system-discipline` |
| React/Next performance | `vercel-react-best-practices` |
| Naming, function size, structure | `clean-code`, `architect` |
| Writing prose, docs, PR text | `unslop`, `technical-writing` |
| Stripping needless comments before review | `no-comments` |

Behaviour rules that always apply: `karpathy-guidelines`. Verify against the real artifact before saying done (`principle-prove-it-works`). On reversible work, proceed and show the result rather than asking (`principle-never-block-on-the-human`). Pause before irreversible actions: force-push, deploys, data deletion.

`poteto-mode` also mentions `cursor-team-kit` tools (`/deslop`, `control-ui`, `control-cli`) that are not installed here. Skip those steps.

## Tooling this repo expects

Check with `command -v <tool>` before relying on one. If it is missing, install it (or tell the user how) instead of working around it.

| Tool | Why | Install |
| --- | --- | --- |
| `node` 22+ | runtime | `nvm install 24` |
| `pnpm` | package manager (never npm or yarn) | `corepack enable` |
| `supabase` (Supabase CLI) | local stack, migrations, project linking | `pnpm add -g supabase` or https://supabase.com/docs/guides/cli, then `supabase login` |
| `gh` | GitHub repo, PRs, status checks | https://cli.github.com, then `gh auth login` |
| `psql` | inspect a database directly | `sudo apt install postgresql-client` |

- Use the `supabase` CLI for Supabase work: `supabase start` (local stack), `supabase link --project-ref <ref>`, `supabase status`. Develop and run migrations against the local stack or a dev project, never production. Never paste a key or connection string into a commit, a chat or a tracked file. The secret key (`SUPABASE_SECRET_KEY`) is server-only and never reaches the browser.
- Linting is `oxlint` from `devDependencies` (`pnpm lint`), no global install needed.
- `DATABASE_URL` is Supabase's Postgres connection string, used by Prisma. Auth and data access use `@supabase/server` (with `@supabase/ssr` for cookies in Next.js). Use the Supabase skill in `.claude/skills/supabase-server`.

## Prompts worth keeping

Use these as written when the situation matches.

- Challenge a plan: "Act as a critical thinking partner. Challenge my assumptions, identify blind spots, and suggest alternative viewpoints."
- Before building: review the code, plan, build, then recheck the new build.
- When unsure of a fact: "You're hallucinating. Look it up." Check the docs or the code instead of answering from memory.
- Unattended work: "Run this to completion and think of something I didn't to make it better and surprise me."
- Do not stop to ask whether to keep going. "No I'm not going to sleep. Keep working." means continue.
- "Yes, please continue" means carry on with the plan, no recap.
- Before ending a long session: "Summarize this conversation in a .md file so I can continue in a fresh one."
- Review as an adversary: poke holes in the idea or diff before calling it good.
- Slow down on a new project: ask clarifying questions one at a time and get approval before building.
- When a rule in this file was broken, re-read it and say which rule was missed.
- No em dashes anywhere.
