# AGENTS.md

## Project

- A general commerce core with a public demo store, built on contracts and data it owns. `Acme` is a placeholder name.
- One package and one process: `src/server.ts` sends each request to the API, Better Auth, payment callbacks, MCP or TanStack Start. Job workers run in the same process.
- `src/features/` holds each feature's routes, jobs, UI and tests. `src/server/` holds the composition root (`deps.ts`), route builders (`base.ts`), database, jobs, payments, email and storage. `src/routes/` holds pages only.
- Ideas that are not built are in `docs/later.md`.
- No backward compatibility, migration bridges or shims unless asked.
- Prefer in-process libraries over platforms that own the data model or the API.

## Working

- Bun is the runtime and package manager. After changing code run `bun check` (format, lint, typecheck, tests).
- `bun run setup` prepares the local database, `bun run seed` restores the demo data, and `bun run test:e2e` runs the browser test against a production build (`PLAYWRIGHT_CHANNEL=chrome` uses the installed browser).
- Restart `bun dev` after changing routes' contracts, jobs or anything in `deps.ts`: they are built once per process.
- Organize by feature, not technical layers. Files are named by role: `*.store.routes.ts`, `*.admin.routes.ts`, `*.job.ts`, `*.unit.test.ts`, `*.integration.test.ts`. `ui/` is the store's, `admin/` the admin's.

## API

Built with [better-rest](https://better-rest.vercel.app/llms.txt), the only source of app data for the store, admin, assistant and MCP.

- No Start server functions or Start server routes. Plain routes exist only where another party defines the protocol: Better Auth, payment callbacks, MCP.
- The handler is the implementation; there is no service layer. Logic shared by several handlers, jobs or callbacks, or naming a real domain concept, becomes a helper next to the feature taking its dependencies as arguments.
- Handlers return values directly and response types are inferred; timestamps are ISO strings. Values with localized columns go through `resolveLocalizedFields(value, context.locale)`.
- Access and rate limits are route metadata. A route without `access` requires an admin, so public routes are marked explicitly. The levels are `PUBLIC`, `OPTIONAL_CUSTOMER`, `CUSTOMER` and `ADMIN`. `tool: true` exposes a route to the assistant and MCP, and a test lists the exposed routes.
- Dependencies come through context and are built in the composition root. No other module reads `process.env`.
- Handlers that write more than once or enqueue jobs use the transaction builders (`storeTxRoute`, `customerTxRoute`, `adminTxRoute`). The admin one also writes the action log, so admin writes use it. Handlers calling external services must not hold a transaction: they use the plain builders and open explicit transactions.
- Route modules must be free of side effects on import, because contract extraction imports them without an environment. Import anything with side effects as `import type`.
- Expected business failures the UI handles are `routeError` definitions declared with `.error(Def)` on every route that can throw them. Failures the UI should prevent use a plain `RouteError`.
- Params, query and headers use `z.coerce.number<number>()` / `z.coerce.date<Date>()`, never bare `z.coerce.*`, and `z.stringbool()` for booleans.

## Frontend

- Pages and components use the typed better-rest client and its TanStack Query utilities. No hand-written response types or fetch wrappers.
- Keep feature logic out of route files.
- Use what shadcn/ui ships before writing a component. Add components with its CLI.
- `src/components/shadcn/` is written only by the CLI: no hand edits, excluded from lint and format. A component that needs real changes moves to `src/components/`.
- Style only with the tokens in `globals.css`: no default Tailwind palette, no arbitrary values. The store and the admin share every color. The store's own fonts, corners and hero are in the `[data-theme="store"]` block.
- A store page that starts with a full-width hero sets `staticData: { hasHero: true }` and its own margins.
- Store UI strings live in `en.json` and are read through `use-intl`. Form validation messages and the admin are plain English in code.
- Do not name a file `src/client.ts`: Start treats it as the browser entry.

## Database

- Drizzle 1.0 with node-postgres. No migrations: schema changes are pushed.
- Money is integer cents, with a `_cents` / `Cents` suffix. Percentages are not money.
- In relational queries an `undefined` filter value (or `where: undefined`) throws at runtime, and `null` is not `IS NULL`.
- Integration tests start their own database in Docker.

## Docs

Design notes in `docs/`: checkout and payments, job queue, admin action logs, storefront visibility, guest order access (emailed links are planned).
