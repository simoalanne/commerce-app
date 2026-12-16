# Admin Action Logs

An operational audit trail of admin writes: who did what, when, and how it ended. Not a field-level history, and not a replacement for payment provider logs, job logs or backups.

## Model

The middleware of `adminTxRoute` (`src/server/base.ts`) writes one `admin_action_log` row per request. The route is the action, so there are no call sites:

- `adminAccountId`: the admin. The email is joined from the user when the log is read, not stored.
- `route`: method and path, such as `PUT /api/admin/products/:id`.
- `params` and `body`: the validated request.
- `status` and `result`: the response status and body, or the error's status and `{ code, data }`.

A successful action is logged in the route's transaction, so the log commits with the change. A failed one rolls back and is logged after. Requests rejected before the handler (auth, validation) are not logged.

Routes on the plain `adminRoute` are not logged; the only non-read among them creates presigned upload URLs, which changes nothing.

If a route ever takes a body field that must not be stored, such as a password, add a route meta option to leave it out.

## Admin Page

The action log page lists the latest 1000 rows; a row opens its params, body and result.

## Retention

None yet. When volume justifies it, add a scheduled cleanup job rather than request-path logic.
