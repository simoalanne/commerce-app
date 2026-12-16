# Acme

A general commerce core (catalog, cart, checkout, orders, refunds, admin) with a public demo store, built on contracts and data it owns. `Acme` is a placeholder name.

![The store's product list](docs/images/store.png)

## Why It Exists

- **A system-design example.** Commerce is a well-understood domain with real complexity: stock reservation, payment reconciliation, refunds, background jobs. In production you'd usually buy much of it. Here it's built deliberately, and the docs explain the trade-offs.
- **An example of [better-rest](https://better-rest.vercel.app).** One typed contract serves the store, the admin, a shopping assistant and external agents.
- **An experiment in agent-driven development.** Owning a small set of primitives should make work predictable for people and agents alike: the typecheck says what a change broke, and one command verifies it.

## Run It

Needs [Bun](https://bun.sh) and Docker. No accounts and no `.env` file.

```sh
docker compose up -d
bun install
bun run setup
bun dev
```

The store is at <http://localhost:3000>, the admin at <http://localhost:3000/admin> (`admin@example.com` / `admin-password`).

## Where To Look

**Break a payment.** Check out and choose the test payment. Its page can pay, cancel, report the same payment twice, or pay after the order expired. The order and its stock stay correct.

- [`payment-reconciliation.ts`](src/features/checkout/payment-reconciliation.ts): the one function that settles every payment event
- [Its tests](src/features/checkout/payment-reconciliation.integration.test.ts) and [the checkout tests](src/features/checkout/checkout.integration.test.ts), including two buyers competing for the last item
- [The trade-offs](docs/checkout-payment-tradeoffs.md) of reserving stock before payment
- [The browser test](e2e/purchase.test.ts): a guest cancels, buys, and an admin refunds

**One contract, four clients.** Routes are the only source of app data. The server-rendered store calls them in-process, the browser and admin over HTTP, and the assistant and `/mcp` as tools. Marking a route with `tool: true` is what exposes it to models, and [a test](src/features/assistant/assistant.integration.test.ts) lists exactly which ones are.

**The shopping assistant.** It searches with the store's own routes and fills the cart in the browser. It cannot reach checkout, orders or the admin. It is off until a model is configured.

## Admin

| Overview                                    | Orders                                  |
| ------------------------------------------- | --------------------------------------- |
| ![Overview](docs/images/admin-overview.png) | ![Orders](docs/images/admin-orders.png) |
| **Branding and store settings**             |                                         |
| ![Settings](docs/images/admin-settings.png) |                                         |

## Deploy It

One process next to a PostgreSQL 18 database. It has to stay up, because the job worker runs inside it.

```sh
bun install
bun run build
bun run db:push
bun run seed                                      # demo data; replaces what is there
ADMIN_PASSWORD=... bun run grant-admin <email>
bun run start
```

Production needs these variables, and refuses to start without them:

| Variable       | Value                         |
| -------------- | ----------------------------- |
| `DATABASE_URL` | PostgreSQL connection string  |
| `PUBLIC_URL`   | The address visitors use      |
| `APP_SECRET`   | At least 32 random characters |

Common optional ones. The rest are in [`env.ts`](src/server/env.ts).

| Variable                                       | Purpose                                                                                        |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `DEMO_MODE=true`                               | Public demo: test payments only, no emails, and data reset daily (`DEMO_RESET_CRON`)           |
| `TRUSTED_PROXY_COUNT`                          | Proxies in front of the server. Rate limits need it to tell visitors apart                     |
| `PAYMENT_PROVIDERS`                            | `PAYTRAIL,TEST` by default. `TEST` and Paytrail's test merchant need `DEMO_MODE` in production |
| `ASSISTANT_ENABLED`, `AI_BASE_URL`, `AI_MODEL` | The assistant, with any OpenAI-compatible API. `AI_API_KEY` if it needs one                    |
| `ASSISTANT_MONTHLY_TOKENS`                     | Token limit of all visitors together                                                           |
| `STORAGE_PROVIDER=r2`, `STORAGE_DIR`           | Uploads go to disk by default, so keep that directory, or use Cloudflare R2                    |
| `EMAIL_PROVIDER=resend`                        | Emails are printed to the console by default                                                   |

Paytrail accepts only `https` return addresses, so it is not offered when `PUBLIC_URL` is `http`. On a laptop the test payment is the only option.

## Built But Not Connected

These work in the API, the database and, where it applies, the admin, but the store has no UI for them:

- Customer accounts, with addresses, favorites, saved carts, order history and data export
- Review submission and review invitations
- Vendor pages and the contact form
- Stripe. Payments and webhooks exist, refunds do not

What may come next is in [docs/later.md](docs/later.md).

## Known Limits

- An order paid in full by a promotion code is not handled separately, and a payment provider may refuse a total of zero.
- The currency is one store setting and is not saved on each order. Changing it relabels old orders.
- Schema changes are pushed. There are no migrations.

## Docs

- [AGENTS.md](AGENTS.md): architecture, conventions and workflow.
- Design notes: [checkout and payments](docs/checkout-payment-tradeoffs.md), [job queue](docs/job-queue.md), [admin action logs](docs/admin-action-logs.md), [storefront visibility](docs/storefront-visibility.md), [guest order access](docs/guest-order-access.md) (partly planned).
