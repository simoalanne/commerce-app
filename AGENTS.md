# AGENTS.md

## Project

- A general commerce core with a public demo store, built on contracts and data it owns. `Acme` is a placeholder name.
- `docs/spec.md` describes what is being built and in which order. It is preliminary and can change when that makes sense.
- The app is being rebuilt as one package at the repo root. `apps/` and `packages/` hold the old code: a source to port from, deleted as it is replaced. Do not follow its structure. Conventions below describe the new code.
- No backward compatibility, migration bridges or shims unless asked.
- Prefer in-process libraries over platforms that own the data model or the API.

## Working

- Bun is the runtime and package manager. After changing code run `bun check` (format, lint, typecheck, tests).
- The spec is implemented in one branch.
- Organize by feature, not technical layers.

## API

Built with [better-rest](https://better-rest.vercel.app/llms.txt), the only source of app data for the store, admin, assistant and MCP.

- No Start server functions or Start server routes. Plain routes exist only where another party defines the protocol: Better Auth, payment callbacks, MCP.
- The handler is the implementation; there is no service layer. Logic shared by several handlers, jobs or callbacks, or naming a real domain concept, becomes a helper next to the feature taking its dependencies as arguments.
- Handlers return values directly and response types are inferred; timestamps are ISO strings. Values with localized columns go through `resolveLocalizedFields(value, context.locale)`.
- Access and rate limits are route metadata. A route without `access` requires an admin, so public routes are marked explicitly. `tool: true` exposes a route to the assistant and MCP.
- Dependencies come through context and are built in the composition root. No other module reads `process.env`.
- Handlers that write more than once or enqueue jobs use the transaction builders. The admin one also writes the action log, so admin writes use it. Handlers calling external services must not hold a transaction: they use the plain builders and open explicit transactions.
- Route modules must be free of side effects on import, because contract extraction imports them without an environment. Import anything with side effects as `import type`.
- Expected business failures the UI handles are `routeError` definitions declared with `.error(Def)` on every route that can throw them. Failures the UI should prevent use a plain `RouteError`.
- Params, query and headers use `z.coerce.number<number>()` / `z.coerce.date<Date>()`, never bare `z.coerce.*`, and `z.stringbool()` for booleans.

## Frontend

- Pages and components use the typed better-rest client and its TanStack Query utilities. No hand-written response types or fetch wrappers.
- Keep feature logic out of route files.
- Use what shadcn/ui ships before writing a component. Add components with its CLI.
- `src/components/shadcn/` is written only by the CLI: no hand edits, excluded from lint and format. A component that needs real changes moves to `src/components/`.
- Style only with the tokens in `globals.css`: no default Tailwind palette, no arbitrary values.
- Store UI strings live in `en.json` and are read through `use-intl`. Form validation messages and the admin are plain English in code.
- Do not name a file `src/client.ts`: Start treats it as the browser entry.

## Database

- Drizzle 1.0 with node-postgres. No migrations: schema changes are pushed.
- Money is integer cents, with a `_cents` / `Cents` suffix. Percentages are not money.
- In relational queries an `undefined` filter value (or `where: undefined`) throws at runtime, and `null` is not `IS NULL`.
- Integration tests start their own database in Docker.

## Docs

Design notes in `docs/`: checkout and payments, job queue, admin action logs, storefront visibility, guest order access (planned).
