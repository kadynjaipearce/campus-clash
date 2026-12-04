---
name: add-server-action
description: Add a server action or route handler to this app. Use for any form handler, mutation or webhook.
---

Follow CLAUDE.md and the karpathy-guidelines skill.

1. Server action for the app's own UI, route handler for webhooks/integrations. Put `actions.ts` and `schemas.ts` beside the route that uses them.
2. Parse input with a zod schema once, at the edge.
3. If the app has auth, get the session through the shared helper, reject signed-out callers, check the permission (never a role name), then validate input, on every call. With no auth yet, skip this and validate input only.
4. If there are users, scope every query by the session user id. Never fetch by a client-supplied id alone.
5. Call a query function. Do not use Prisma inline in the handler.
6. Multi-row writes go in one `$transaction`, safe to run twice. Email/SMS/outside calls happen after commit.
7. Add tests in `tests/<area>/`: happy path, invalid input (plus signed out, missing permission and another user's id once auth exists), and what was written (or not) in the database.
8. Run `pnpm lint`, `pnpm typecheck`, tests. Report files touched and anything unverified.
