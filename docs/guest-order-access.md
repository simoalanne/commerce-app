# Guest Order Access

Status: planned. Replaces the order `claimToken`. See `roadmap.md`. When this ships, `safe-token-handling.md` is deleted and this doc is trimmed to describe how guest access works, not how to build it.

Guests reach their orders only through links sent to them. Each link carries its own token, scoped to one purpose and expiring; the token's only use is to be exchanged for the short-lived capability JWT, as today.

## Why

The current `claimToken` is one uuidv7 per order, stored in plain text, that never expires and grants every guest operation. It is copied into the payment provider's metadata and return URL, the confirmation and review invitation emails, and the outbound `orderPaid` webhook. Anyone who saw any of these can read the order (name, address, phone) and post its review, permanently, with no way to revoke it.

## Access tokens

`order_access_token`: `orderId`, `scope` (`read` | `review`), `tokenHash` (unique), `expiresAt`, `createdAt`.

- The raw token is 32 random bytes, appears only in the link, and is stored as its SHA-256 hash.
- A token is created when its link is sent, one per link.
- `POST /orders/access-token` is the only place a token is accepted. It checks the hash, expiry, scope and order status (`review` requires `SHIPPED`) and returns the 30-minute capability JWT. The store's `access-token` routes keep putting that in an httpOnly cookie and redirecting to a clean URL.
- Revoking a link is deleting its row. Anonymizing an account deletes its orders' tokens.

## Links

| Link                  | Scope  | Lifetime                      | Use        |
| --------------------- | ------ | ----------------------------- | ---------- |
| Payment return URL    | read   | pending-order expiry + 30 min | single-use |
| Confirmation email    | read   | 30 days                       | reusable   |
| Review invitation     | review | 30 days                       | reusable   |
| "Find my order" email | read   | 24 hours                      | reusable   |

The payment return link only needs to last from starting payment until the provider redirects back. The success page then runs on the capability, and refreshes use the clean URL. Deleting the row on exchange makes the URL worthless in provider logs and browser history. A late or repeated return lands on a page pointing to the confirmation email.

## Find my order

Order number and email. If they match an order, a new read link goes to the order's email. The response is the same either way, and the route is rate-limited. Order number and email never grant access by themselves.

## No tokens to third parties

Payment metadata carries only the `orderId`; the return URL is built when the payment is created. Outbound webhooks carry the `orderId`, not links.

## Accounts

Orders placed while signed in belong to that account. Guest orders stay guest orders: there is no linking by email (dropped with the Better Auth swap). `hasBeenLinkedToCustomerAccount` and `claimToken` are removed.

## Later

An explicit "Add to my account" action on the guest order page for signed-in customers. Reaching the page already proves access to the order's mailbox, so it needs no email matching.
