# Acme

A general commerce core (catalog, cart, checkout, orders, refunds, admin) with a public demo store, built on contracts and data it owns. `Acme` is a placeholder name.

## Why It Exists

- **A system-design example.** Commerce is a well-understood domain with real complexity: stock reservation, payment reconciliation, refunds, background jobs. In production you'd usually buy much of it. Here it's built deliberately, and the docs explain the trade-offs.
- **An example of [better-rest](https://better-rest.vercel.app).** One typed contract serves the store, the admin, a shopping assistant and external agents.
- **An experiment in agent-driven development.** Owning a small set of primitives should make work predictable for people and agents alike: the typecheck says what a change broke, and one command verifies it.

## Status

Not deployed. The app is being rebuilt as one package, as described in [docs/spec.md](docs/spec.md). `apps/` and `packages/` hold the code it is ported from.

## Docs

- [AGENTS.md](AGENTS.md): architecture, conventions and workflow.
- [Spec](docs/spec.md): what is being built and in which order.
- Design notes: [checkout and payments](docs/checkout-payment-tradeoffs.md), [job queue](docs/job-queue.md), [admin action logs](docs/admin-action-logs.md), [storefront visibility](docs/storefront-visibility.md), [guest order access](docs/guest-order-access.md) (planned).
