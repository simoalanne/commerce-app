# Spec: One-Package Commerce Demo

- Preliminary: it is committed, and it can change during implementation when that makes sense.
- It is implemented in one branch.
- It wins over the other docs where they disagree.
- It is deleted when the work is done. The Later list moves elsewhere first.

## Goal

A public store that anyone can open, browse, ask a shopping assistant about, and buy from with a test payment. Behind it is one small codebase that a technical reviewer can understand quickly and run locally without any accounts.

It should show four things:

1. **The hard parts of commerce are handled:** stock reservation, late and duplicate payment events, refunds, background jobs.
2. **One typed contract serves everything:** the store, the admin, the assistant and external agents all use the same better-rest routes.
3. **Decisions are deliberate,** with the trade-offs written down.
4. **It can be verified:** one command and CI say whether a change broke something.

### Done when

- A stranger can browse, use the assistant, check out with a test payment and see the order become paid, without signing up.
- A reviewer can trigger a duplicate and a late payment from the test payment page and see that the order and stock stay correct.
- A fresh clone runs with `docker compose up -d`, `bun install`, `bun run setup` and `bun dev`, with no accounts and no `.env` file.
- The README shows the admin in screenshots, explains how to run it, and links to the reconciliation code, its tests and the trade-offs.
- `bun check` and CI are green, including one browser test of the whole purchase.

## Architecture

One package, one process, one origin, one deploy.

```text
Bun.serve
├── /assets/*        built client files
├── /api/*           better-rest app (store, admin, assistant routes)
├── /api/auth/*      Better Auth
├── /api/payments/*  payment provider callbacks and the test payment page
├── /mcp             read-only store tools for external agents
└── everything else  TanStack Start: store pages (SSR) and /admin (client only)

In the same process: pg-boss workers. Outside it: PostgreSQL.
```

TanStack Start renders the pages. Its server entry is a plain `fetch(request)` function, so `Bun.serve` runs it directly beside better-rest. File-based routing is for pages only.

### Rules that keep better-rest the source of truth

- All app data goes through better-rest routes. No Start server functions (`createServerFn`) and no Start server routes.
- Page loaders call the same typed client as components. On the server the client uses `fetch: app.fetch`, so there is no network call. In the browser it uses HTTP.
- The server-side client forwards the visitor's cookies and address, so auth and rate limits behave the same in SSR.
- The client gets its contract from `extractContract` through a build macro. No generated files and no `postinstall` step. Route modules therefore stay free of side effects on import.
- The store and the admin have separate contracts, so the store does not download the admin's.
- Plain routes exist only where another party defines the protocol: Better Auth, payment callbacks, MCP.

### Stack

Bun (runtime and package manager), TanStack Start, Router and Query, better-rest, Drizzle and PostgreSQL 18, pg-boss, Better Auth, Tailwind 4, shadcn/ui on Base UI, AI SDK, use-intl, Zod, Vitest, one Playwright test, oxlint, oxfmt, lefthook.

### Layout

```text
src/
  routes/       pages only: store, checkout, admin
  features/     catalog, cart, checkout, orders, refunds, promotions, assistant, admin-log
                each holds its routes, logic, UI and tests
  server/       composition root, base routes, db, jobs, payments, auth, email, storage, mcp
  components/   shared components we maintain
    shadcn/     added by the shadcn CLI, not edited
  globals.css   every design token
  lib/          API client, small pure helpers
  server.ts     sends each request to the API, auth, MCP or Start
serve.ts        production: static files, Bun.serve, shutdown
scripts/        setup, seed, grant-admin
```

Do not name a file `src/client.ts`. Start treats it as the browser entry, and hydration silently stops.

## What Happens To Existing Code

**Port as is, with tests:** the schema, customer and admin routes, stock, checkout, reconciliation, refunds, jobs, search, emails, PDF invoices, storage adapters, localized content columns, the action log and rate limiting. Edits are limited to the new package layout, better-rest's new name, auth, order access and removing cache invalidation.

**Port with small changes:** every dashboard page. The router, auth and API client change, and the components move to the setup under UI. Page structure and behavior stay.

**Rewrite:** the storefront UI. It is tied to Next.js, Clerk and about 9,900 lines of CSS. Reuse its behavior, cart logic and messages.

### What the store connects

- Products, categories, search, cart, checkout, order status with PDF download
- Vendor name and reviews on the product page
- Legal documents

Everything else is ported at the API, database and admin level only. The README lists those features as built but not connected.

### What is deleted

| What                                                              | Why                                  |
| ----------------------------------------------------------------- | ------------------------------------ |
| pnpm workspaces, `@acme/shared` as a package, generated contracts | There is one package                 |
| Storefront cache tags, their jobs, the internal API key           | They exist for Next.js caching       |
| Clerk, the `AuthProvider` interface, user syncing                 | Replaced by Better Auth              |
| Bearer tokens in the browser, CORS                                | One origin, so session cookies work  |
| `claimToken`, order capability JWTs, token exchange routes        | Replaced by one cookie, see Checkout |
| Locale routing and next-intl's Next.js parts                      | `use-intl` covers the rest           |

## Features

### Store

Home, product list with search and category filter, product page, cart, checkout, order status page. SSR with titles, descriptions, social previews and a sitemap. Cart, checkout and order pages are not indexed. Policy pages show the legal documents edited in the admin.

### UI

Use what shadcn/ui ships before writing anything. Check its components, blocks and AI Elements first, and compose those.

**Setup**

- `shadcn init` for TanStack Start with its current defaults: Base UI, the Nova style, neutral base color, CSS variables, Lucide icons, Geist.
- One change to the defaults: `aliases.ui` is `@/components/shadcn`, so the CLI writes there and fixes the imports itself.
- Install the official shadcn skill (`skills add shadcn/ui`), so agents use current component APIs.

**Who owns which component**

- `src/components/shadcn/` is only written by `shadcn add`. It is not edited by hand, so it can be updated with the CLI.
- It is excluded from linting, formatting and unused-code checks, as is the `use-mobile` hook the CLI adds. It is still typechecked. Unused variables are the linter's job, not TypeScript's, because some generated files have them.
- Adjust a component from outside, through its props, variants and `className`. If it needs more than that, move it to `src/components/` and maintain it there.
- Our shared components live in `src/components/`. A component used by one feature lives with that feature.

**Tokens**

- Every color, font, radius and shadow is a token in `globals.css`, using shadcn's names. Add tokens there for what it lacks, such as `success` and `warning`.
- Tailwind's default palette is removed with `--color-*: initial`, keeping only black and white for shadcn's overlays. A class like `bg-red-500` then does nothing. The old dashboard has about 50 of these to replace with tokens while porting.
- No arbitrary values in our own components.
- Store branding overrides `primary` and `primary-foreground` at runtime from the settings row. Colors stored as data, such as tag colors, are inline styles.

**Which component for what**

| Need                     | Use                                               |
| ------------------------ | ------------------------------------------------- |
| Forms                    | `field` with the existing React Hook Form and Zod |
| Tables                   | `table` with the existing TanStack Table code     |
| Admin shell              | `sidebar`, `breadcrumb`                           |
| Cart, filters on mobile  | `sheet`                                           |
| Confirmations            | `alert-dialog`                                    |
| Searchable selects       | `combobox`                                        |
| Notifications            | `toast`, the Base UI one, replacing Sonner        |
| Loading, empty, progress | `skeleton`, `empty`, `spinner`                    |
| Rendered markdown        | shadcn's typeset, replacing the typography plugin |
| Chat                     | See Shopping assistant                            |

The dashboard's components are on Radix. Add the Base UI versions with the CLI and update their usage, mainly `asChild` to `render`. The skill covers this migration. `data-table`, `entity-page`, `entity-select` and `copy-button` are our own, so they move to `src/components/`.

**Store pages**

| Page              | Content                                                               | Built from                                           |
| ----------------- | --------------------------------------------------------------------- | ---------------------------------------------------- |
| `/`               | Featured products, categories                                         | `card`, `item`                                       |
| `/products`       | Grid, search, category filter, sorting. All of it lives in the URL.   | `card`, `input-group`, `native-select`, `pagination` |
| `/products/$slug` | Images, price, stock, quantity, description, reviews                  | `carousel`, `badge`, `button-group`                  |
| Cart              | Opens from the header on every page                                   | `sheet`, `item`                                      |
| `/checkout`       | Contact, address, promotion code, payment method, summary on one page | `field`, `radio-group`, `card`                       |
| `/orders/$id`     | Status, updated while payment is pending, items, PDF                  | `card`, `badge`                                      |
| `/legal/$key`     | One legal document                                                    | typeset                                              |

- `ProductCard` is one component, used by the store pages and the assistant.
- The cart keeps its cookie and existing logic.
- Product pages need a lookup by slug. The current store loads a map of the whole catalog to find an ID.
- The test payment page stays plain HTML outside the app, since it stands in for an external provider.

### UI text

The store ships in English only, but its UI strings are not hardcoded.

- Store UI strings live in one `en.json` and are read through `use-intl`, the framework-independent core of next-intl. Carry over the existing messages and `useTranslations` calls where the rewritten UI still uses them.
- Form validation messages and the admin are plain English in code.
- URLs have no locale. Catalog content keeps its localized columns and existing helpers, filled in English only.

### Checkout and payments

- Keep the current model: reserve stock when payment starts, commit it when paid, release it on expiry. A late payment on an expired order becomes paid, and any stock shortfall is recorded.
- **Paytrail** is the main payment option, using the public test merchant that Paytrail documents, so it needs no account.
- **Test payment page**, next to it. It works offline and offers: pay, cancel, pay twice, and pay after the order expired. The last two make the reconciliation logic visible to a reviewer.
- Order access: creating a payment sets a signed, httpOnly cookie for that order. The status page accepts that cookie or the signed-in owner. Tokens no longer appear in URLs or payment metadata.

Fix while porting. These are problems in the current code:

- Paytrail orders are settled only by its server-to-server callback, which cannot reach `localhost`. Send the customer's return through our own endpoint, which verifies the same signature, reconciles, then redirects. Reconciliation already tolerates both arriving. Confirm in phase 2 that Paytrail accepts local URLs.
- The test payment page settles any order ID posted to it. That is fine on a laptop but not in public. Sign its parameters.
- Reconciliation does not check that a payment ID matches the one stored on the order. It should reject and log a mismatch.
- Guest checkout reveals whether an email has an account and attaches guest orders to that account by email. Remove both.

### Sign-in and admin

- Better Auth with email and password, sessions in our database, httpOnly cookies. Use its `relations-v2` Drizzle adapter, which accepts the Drizzle version in use.
- The `access` metadata on routes stays the only authorization rule. Change the default: a route without it requires an admin, so public routes are marked explicitly.
- `/admin` lives in the same app and is not linked from the store. The first admin is created by `bun run setup` locally, or a script on a server.
- Sign-in is for admins.

### Shopping assistant

One job: help a visitor find products and fill the cart.

**Flow**

1. The browser sends the conversation to `POST /api/assistant` with the AI SDK's `useChat`.
2. The route validates the messages, runs `streamText` with the tools, and streams the AI SDK's UI messages back through better-rest's `raw()` response.
3. Store tools run on the server by calling the routes in-process. The cart tool runs in the browser, which reports the result so the model can continue.

**Tools**

| Tool                                 | Runs    | Source                                                       |
| ------------------------------------ | ------- | ------------------------------------------------------------ |
| Search products                      | Server  | Route marked `.meta({ tool: true })`                         |
| Read a product                       | Server  | Same                                                         |
| List categories                      | Server  | Same                                                         |
| `add_to_cart` (product ID, quantity) | Browser | Defined beside the assistant route, without a server handler |

- `createToolsFromRoutes` makes the server tools, filtered to the marked routes. better-rest documents the mapping to AI SDK tools. Names, descriptions and arguments come from the routes, so there are no second definitions.
- Each call gets the visitor's own request context, so the same access rules apply. Nothing the model writes becomes context.
- `add_to_cart` loads the product through the normal client and uses the same cart function as the product page, with its stock and purchase limits. A refused addition is reported back to the model.
- The assistant has no tool for checkout, payment, orders or the admin.

**UI**

- A button on store pages, except checkout, opens a `sheet`. Its code loads on first open.
- Built from shadcn's chat components: `message-scroller`, `message`, `bubble`, `marker` and `trace`. The layout follows its AI Elements patterns for chat, prompt input, tool and suggestion. These replace the older AI SDK Elements package, which is being deprecated.
- Tool calls show as `trace` lines while running. Product results render as `ProductCard`, using the route's output, so prices and stock never come from the model's text.
- Replies are markdown, rendered with Streamdown inside a typeset.
- The conversation survives page changes and is gone after a reload. It is not stored.
- There is a stop button. Rate limit, usage cap and provider errors each show a clear message.

**Limits**

- Message count and size, steps per reply, and output length are capped in the route, next to its rate limit.
- Token use is added up in the database, so the total cap survives restarts. Over the cap, the route returns a typed error.
- Without a model configured, the button is hidden and everything else works. The model provider is configuration.

**Tests**

- The list of tools is exactly the marked routes, so exposing a new one is always deliberate.
- The route runs against the AI SDK's mock model: search, add to cart, reply, and each limit.

`my-portfolio` has a working example of the route and its validation. Its chat components are from the older package.

### MCP

`/mcp` exposes the same marked tools to external agents, read-only and without sign-in.

### Configuration

- **Environment:** parsed once at startup, in the composition root. Every variable has a local default. In production, missing required values stop the start with a clear message. Features are switched on explicitly, not by which keys happen to exist.
- **Store settings:** one database row, filled by the seed. It holds branding, company details, currency, VAT and order timings. Branding is editable in the admin. No store name is hardcoded.

### Demo safety

- Test payments only. In demo mode the server refuses to start with any Paytrail merchant other than the public test one.
- Checkout is prefilled with fictional details, with a short notice not to enter real ones. Demo mode sends no email.
- A scheduled job resets catalog, stock and orders on a schedule.
- Rate limits on checkout and the assistant. The assistant also has a total usage cap, so a public demo cannot run up a bill.

## Order Of Work

Each phase ends with a green `bun check`, a working app and a commit. Old code stays in `apps/` for reference until its replacement works, then is deleted in the same phase.

**1. Walking skeleton**
Single package, Start, better-rest, the shadcn setup, database, pg-boss, seed, one product list page and one product page. `bun check` and CI.
_Ends when:_ the production build serves the pages, and a job enqueued by a route runs.
_Prove early:_ workers are not duplicated when dev reloads the server, macros resolve the import aliases, and visitor addresses are correct behind a proxy, with the number of proxies configurable.

**2. Commerce core**
Port the schema, all customer and admin routes, jobs and tests. Add the settings row and make the fixes above. Use neutral names in fallbacks, examples and test data. Until phase 4, admin routes reject everyone, and tests provide the admin.
_Ends when:_ integration tests cover paid, canceled, duplicate, late, mismatched payment and two buyers competing for the last item.

**3. Storefront**
The connected store pages, cart, checkout, test payment page, metadata and sitemap, plus the browser test. Delete `apps/online-store`.
_Ends when:_ a guest can buy something in the production build. This is the first version worth sharing.

**4. Admin**
Better Auth for admins, the dashboard pages, and the settings page. Delete the rest of `apps/` and `packages/`.
_Ends when:_ a fresh clone can be set up, signed in to and used to refund an order.

**5. Assistant and MCP**
Tool metadata, the assistant, its limits, `/mcp`.
_Ends when:_ the assistant can find a product and put it in the cart, and a test proves it cannot reach unmarked routes.

**6. Launch**
Demo mode and scheduled reset, product images, README with screenshots, trade-off doc, final pass over the docs.
_Ends when:_ everything under "Done when" is true.

Porting what already works comes before new features. If something has to wait, it is new features the demo works without, moved to Later in this order: `/mcp`, the branding page, the assistant. The shop, payments and admin are not cut.

## Docs After This

`README.md`, `AGENTS.md` and the design notes in `docs/`: checkout and payments, job queue, admin action logs, storefront visibility, guest order access. Each phase updates what it changes.

## Running It

`bun run build` and `bun run start` next to a PostgreSQL 18 database, configured through environment variables. No host-specific code.

The process has to stay up, because the job worker runs inside it: it releases expired stock reservations, sends emails, retries failures and resets the demo.

## Later

1. Order timeline on the status page: reserved, paid, duplicate ignored, stock committed.
2. Customer accounts: sign-up with emailed codes, password reset, Google sign-in, account deletion and data export. These also connect favorites, saved carts, addresses, order history and "Add to my account" for guest orders.
3. Emailed guest order links with hashed, expiring tokens, as designed in `guest-order-access.md`. These also enable the review invitation and "Find my order".
4. Admin agent with one bounded job, its actions in the action log.
5. Admin tools over MCP with OAuth.
6. Stripe alongside Paytrail, vendor pages, the contact form.
7. Replace the search document table with a direct query.
8. Finnish, product variants, shipping options, several currencies, VAT per product.
9. Payment provider credentials managed in the admin, encrypted.
10. Cleanup of old action log rows.
