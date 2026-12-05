# Campus Clash

Next.js 16 · React 19 · Tailwind 4 · Supabase · Prisma 7 · zod env validation · oxlint.

## Setup

### 1. Prerequisites

| Tool | Install |
| --- | --- |
| Node 22+ | `nvm install 24` |
| pnpm | `corepack enable` |
| Supabase CLI | `pnpm add -g supabase`, then `supabase login` |
| GitHub CLI | <https://cli.github.com>, then `gh auth login` |
| `psql` (optional) | `sudo apt install postgresql-client` |

### 2. Install and configure

```bash
pnpm install
cp .env.example .env     # fill in the values below
pnpm db:generate         # generates the Prisma client into src/generated/prisma
pnpm db:migrate          # apply migrations to your dev database
pnpm dev                 # http://localhost:3000
```

### 3. Environment variables

All variables are validated at startup by `src/lib/secrets.ts`. The app refuses to start if one is missing or malformed.

| Variable | Where it comes from |
| --- | --- |
| `DATABASE_URL` | Supabase project, Settings, Database, connection string |
| `SUPABASE_SECRET_KEY` | Supabase project, Settings, API keys. Server only, never in the browser |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |

`NEXT_PUBLIC_*` values are exposed to the browser and baked in at build time. Never commit a real `.env*` file.

### 4. Supabase

```bash
supabase login
supabase link --project-ref <ref>   # link to your project
supabase start                      # optional: full local stack
```

Use a local stack or a separate dev project for development. Run migrations against production only on purpose.

## Scripts

| Command | Does |
| --- | --- |
| `pnpm dev` / `build` / `start` | Run, build (runs `prisma generate` first), serve |
| `pnpm test` / `test:watch` | Vitest, tests live in `tests/` |
| `pnpm check` | lint, typecheck, tests and build in one go |
| `pnpm lint` | oxlint |
| `pnpm typecheck` | `tsc --noEmit` (run `pnpm db:generate` first on a fresh checkout) |
| `pnpm db:migrate` | `prisma migrate dev` |
| `pnpm db:generate` | `prisma generate` |

A Husky pre-commit hook runs lint, typecheck and tests on every commit. There is no CI, so the hook is the only gate.

## What is already set up

- **UI:** shadcn/ui components in `src/components/ui/` (button, card, input, dialog, sheet, table, tabs, select, toast and more), dark mode, Lucide icons. Add more with `pnpm dlx shadcn@latest add <name>`.
- **Auth:** none yet. Supabase Auth (`@supabase/server` + `@supabase/ssr`) is the quickest option if you need it.
- **Data:** Prisma 7 on Supabase Postgres. Edit `prisma/schema.prisma`, run `pnpm db:migrate`.
- **Env:** `src/lib/secrets.ts` validates everything, and the app refuses to start if a value is missing.

## Notes for agents

This applies to every AI coding agent working in this repo (Claude Code, Codex, Cursor and others).

- **Read `CLAUDE.md` first.** It is the source of truth for build rules: env, database, auth, validation, UI, testing, git and tooling. Treat it as the instructions for this repo whichever agent you are.
- **Skills** live in `.claude/skills/`. `supabase-server` is installed in `.agents/skills/` (symlinked into `.claude/skills/`). Use a skill when one covers the task, and read its `SKILL.md` before applying it.
- **Default stance:** the smallest complete change. Reuse what exists, add no unrequested abstraction, and end your report with what you skipped or did not verify.
- **Next.js 16 has breaking changes.** Read `node_modules/next/dist/docs/` before writing Next.js code. Fetch current docs for any other library instead of relying on memory.
- **Ask first** before adding a dependency, service, env var, route or schema change.
- **Environment:** read env only through `src/lib/secrets.ts`, never `process.env`. Never create, edit or commit a real `.env*` file, and never paste keys or connection strings into code, commits or chat.
- **Database:** use the Prisma client from `src/lib/prisma.ts`, scope every query by the caller's id, and ship a migration with every schema change. Develop against a local or dev Supabase, never production.
- **Supabase:** `SUPABASE_SECRET_KEY` is server-only. Use `@supabase/server` with `@supabase/ssr` for cookie-based sessions in Next.js.
- **Check tools** with `command -v <tool>` before relying on them, and install a missing one rather than working around it.
- **Done means run.** Run `pnpm check` (the commit hook also runs lint, typecheck and tests, never skip it with `--no-verify`), and say "unverified" for anything you did not run.
- **Git:** Conventional Commits (`type(scope): summary`, 72 characters max), no em or en dashes in comments, docs or commit messages. Commit and push only when asked. Never force push.

## Idea

### Report Handover

Report handovers for medical practices.\
Event logs:

- What came in
- what the system did
- confidence and uncertainty flags
- who approved it, edited, or denied it

Where it suits best, in rough order \
Medicines at transitions. Medication discrepancies are especially common at hospital admission and discharge. This is a comparison task (what the chart says versus what the next provider has), which software does well and tired humans do badly.

Hospital to aged care or home. Hospital presentations peak at entry to aged care and in the first weeks after discharge, with risk highest where medication lists change and communication lags. This connects to the aged-care workforce from the ABS figures.
Pending results and follow-up. The RACGP lists delayed follow-up of significant test results, unnecessary repeat investigations and medication errors among the risks of poor handover in general practice. A tool can keep an explicit list of open loops and who owns each one.
Shift change. The most useful output is a "what changed since last shift" diff rather than a full summary, since part-time and casual-heavy teams see different slices of each patient.
ED to ward. This is a high-volume transfer, and AI summaries are being tested here.
