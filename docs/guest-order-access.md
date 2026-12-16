# Guest Order Access

Status: the cookie is built (`src/features/orders/order-access.ts`). The emailed links below are planned, see [later.md](later.md).

Checkout sets a signed, httpOnly cookie that lets the buyer's browser read that order. An emailed link gives the same access on another device or after the cookie is gone.

## Access Tokens

`order_access_token`: `orderId`, `scope` (`read` | `review`), `tokenHash` (unique), `expiresAt`, `createdAt`.

- The raw token is 32 random bytes, appears only in the link, and is stored as its SHA-256 hash.
- A token is created when its link is sent, one per link.
- Opening the link checks the hash, expiry, scope and order status (`review` requires `SHIPPED`), sets the order cookie with that scope, and redirects to a clean URL. The token is accepted nowhere else.
- Revoking a link is deleting its row. Anonymizing an account deletes its orders' tokens.

## Links

| Link                  | Scope  | Lifetime |
| --------------------- | ------ | -------- |
| Confirmation email    | read   | 30 days  |
| Review invitation     | review | 30 days  |
| "Find my order" email | read   | 24 hours |

Links go only to the order's email address, never to payment providers or outgoing webhooks.

## Find My Order

Order number and email. If they match an order, a new read link goes to the order's email. The response is the same either way, and the route is rate-limited. Order number and email never grant access by themselves.

## Accounts

Guest orders are not linked to accounts by email. Once customer accounts are connected, the order page can offer an explicit "Add to my account" to a signed-in customer.
