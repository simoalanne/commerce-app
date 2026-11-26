# Configuration

Status: planned, before Better Auth. See `roadmap.md`. When this ships, this doc is trimmed to describe how configuration works.

The core is meant to run any business, set up by that business in the dashboard without touching code or the deployment. Configuration therefore splits by who owns it:

- **Operator** (whoever deploys it): infrastructure. Environment variables, read once at startup.
- **Merchant** (the business): everything about how the store runs. Store settings in the database, edited in the dashboard.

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
- `APP_SECRET`: one root secret, from which purpose-specific keys are derived (order capability signing, credential encryption, later Better Auth). `start` requires it; `dev` sets a local one, so local runs still need no configuration.
- Operational switches, such as serving the API docs, are explicit settings.

`NODE_ENV` and `DeploymentEnvSchema` leave app code: strictness comes from what is chosen (choosing Resend requires its key), not from a mode name.

## Merchant settings

A store settings table, read through one helper, edited on a dashboard settings page through `dashboardTxRoute`, so changes land in the admin action log.

- Store profile and company details (invoices already snapshot them per order).
- Currency, VAT rate and locales.
- Email sender name, address and reply-to; notification toggles (new order notification).
- Order timings: pending order expiry, review invitation delay.
- Payment providers: per provider its credentials and whether checkout offers it. Checkout offers the configured and enabled ones.
- Test payments (today's dev provider): a provider the merchant enables, off by default; the seed enables it locally.

### Credentials

- Encrypted at rest with a key derived from `APP_SECRET` (AES-GCM).
- Write-only in the API: the dashboard sees "configured", never the value.
- Redacted from the admin action log, which otherwise stores request bodies.
- Payment providers are built from settings when used, not at startup, so webhooks and callbacks read the current credentials.

## Handlers, jobs and tests

- Routes, jobs, webhooks and reconciliation get dependencies and settings through their context; job handlers get the same kind of context as routes.
- Tests never read the environment. They build the dependencies they need with explicit values (a filesystem store in a temp directory, a fake email transport) and create settings rows with factories.

## Slices

1. Composition root: operator config parsed once, dependencies built explicitly, contexts for jobs and webhooks, `NODE_ENV` out of app code, tests independent of the environment.
2. Store settings: table, helper, dashboard page; company details, sender identity, notifications, order timings, currency, VAT and locales move there.
3. Payment providers as merchant settings: encrypted credentials, enable toggles, test payments, webhooks reading settings, log redaction.

## Open

- Email transport: operator infrastructure (as above) or a merchant integration with its own credentials.
- Currency and VAT: one store currency and one VAT rate now; multi-currency and per-product tax rules are later commerce extensions.
- The `"Unknown Farm"` vendor fallback in the order view is a leftover of the original business.
