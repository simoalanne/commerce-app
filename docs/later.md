# Later

Ideas that are not built, roughly in order.

1. Customer accounts: sign-up with emailed codes, password reset, Google sign-in, account deletion and data export. These also connect favorites, saved carts, addresses, order history and "Add to my account" for guest orders. The API and tables exist, so most of the work is sign-up, email and the account pages.
2. Order timeline on the status page: reserved, paid, duplicate ignored, stock committed.
3. Emailed guest order links with hashed, expiring tokens, as designed in `guest-order-access.md`. These also enable the review invitation and "Find my order".
4. Admin agent with one bounded job, its actions in the action log.
5. Admin tools over MCP with OAuth.
6. Stripe alongside Paytrail, the contact form, writing a review from the order page.
7. Replace the search document table with a direct query.
8. Finnish, product variants, shipping options, several currencies, VAT per product.
9. Payment provider credentials managed in the admin, encrypted.
10. Cleanup of old action log rows.
