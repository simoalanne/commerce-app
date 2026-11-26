# Configuration

Status: planned, before Better Auth. See `roadmap.md`. When this ships, this doc is trimmed to describe how configuration works.

Business facts live as data in one place, not in code or the environment, so a different business can change them without touching either. Not everything is meant to be configurable, and a fact being data doesn't mean it needs a dashboard page: that comes when someone needs to change it.

- **Operator** (whoever deploys it): infrastructure. Environment variables, read once at startup.
- **Store settings**: business facts. A row in the database, filled by the seed, edited in the dashboard only where needed.

## Why

Today one flat env config holds both, and grew a fix at a time:

- Which provider runs depends on which env vars exist (Resend if its keys are set, R2 if all five keys are set, each payment provider if its keys are set); a partial or stray key changes behavior silently.
- `NODE_ENV` modes bundle behavior: dev payments, API docs, proxy trust, silent email and logging in tests, the strict `DeploymentEnvSchema`.
- `config.ts`, `db`, the job queue and every provider are module singletons built from `process.env` at import. Jobs, webhooks and payment reconciliation import them directly, and `context.config` hands every helper the whole env.
- Business decisions are env vars or constants: company details, sender identity, notification toggles, order timings, enabled payment providers, currency (`"eur"` in five places), VAT (a constant in `calculateOrderPricing`), locales (`["en"]`).

## Operator configuration

Parsed once in the composition root (`index.ts`, and each script), which builds every dependency from explicit values: `createDb(url)`, `createJobQueue(...)`, `createObjectStorage(...)`, `createEmailTransport(...)`. No other module reads `process.env` or imports a global config.

- Database URL, port, public URLs (API, store, dashboard), trusted proxy hops, log level.
- Object storage and email transport: infrastructure the operator provides. Local filesystem and console by default; S3-compatible storage and Resend when configured, chosen explicitly rather than by which keys exist.
- Payment providers and their credentials.
- `APP_SECRET`: one root secret, from which purpose-specific keys are derived (order capability signing, later Better Auth). `start` requires it; `dev` sets a local one, so local runs still need no configuration.
- Operational switches, such as serving the API docs, are explicit settings.

`NODE_ENV` and `DeploymentEnvSchema` leave app code: strictness comes from what is chosen (choosing Resend requires its key), not from a mode name.

## Store settings

A store settings row, read through one helper. Where the dashboard edits a field, it goes through `dashboardTxRoute`, so changes land in the admin action log.

- Company details (invoices already snapshot them per order).
- Currency, VAT rate and locales.
- Email sender name, address and reply-to; the new order notification toggle.
- Order timings: pending order expiry, review invitation delay.
- Which configured payment providers checkout offers. The providers and their credentials stay operator configuration; the dev provider becomes a test payments provider, which the seed enables locally.

## Handlers, jobs and tests

- Routes, jobs, webhooks and reconciliation get dependencies and settings through their context; job handlers get the same kind of context as routes.
- Tests never read the environment. They build the dependencies they need with explicit values (a filesystem store in a temp directory, a fake email transport) and create settings rows with factories.

## Slices

1. Composition root: operator config parsed once, dependencies built explicitly, contexts for jobs and webhooks, `NODE_ENV` out of app code, tests independent of the environment.
2. Store settings: the row and its helper; the facts above move there. Dashboard editing per field when needed.

## Open

- Payment credentials as store data (encrypted, write-only, redacted from the admin log), if merchants should connect providers themselves.
- Email transport: operator infrastructure (as above) or a merchant integration with its own credentials.
- Currency and VAT: one store currency and one VAT rate now; multi-currency and per-product tax rules are later commerce extensions.
- The `"Unknown Farm"` vendor fallback in the order view is a leftover of the original business.
