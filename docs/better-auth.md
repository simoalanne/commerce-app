# Better Auth

Status: planned. Replaces Clerk. See `roadmap.md`. When this ships, this doc is deleted; how auth is used (access metadata, `authContext`, the `/api/auth/*` exception, admins) goes into AGENTS.md and the existing docs.

Users, sessions and credentials move into our database. Better Auth runs in-process on the backend; the frontends keep sending `Authorization: Bearer <token>`, so the rest-rpc clients barely change.

## Backend

### Schema

Better Auth's tables in `schema.ts`, generated once with its CLI and rewritten in our `snakeCase.table` style:

- `user`: `id` (text), `name`, `email`, `emailVerified`, `image`, timestamps. Replaces `user.clerk_id`.
- `session`: token, user, expiry, IP and user agent. Database sessions, not stateless JWTs: sign-out and account deletion revoke access immediately.
- `auth_account` (Better Auth's `account` model, renamed with `modelName` so it doesn't read like `customer_account` / `admin_account`): credential password hashes and Google links.
- `verification`: email OTPs.

`customer_account.userId` and `admin_account.userId` reference `user.id`. Both tables stay: customer data hangs off the integer `customerId`, the admin action log off `admin_account.id`.

### The auth instance

`src/integrations/auth/auth.ts` exports `createAuth({ db, config, email })` returning `betterAuth({...})`:

- `drizzleAdapter(db, { provider: "pg", schema })`, experimental joins off.
- `emailAndPassword` enabled.
- `emailOTP` plugin for email verification and password reset. Codes typed into the store's auth modal, as today; no cross-origin redirect links.
- `bearer` plugin.
- `socialProviders.google`, only when `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are set.
- `databaseHooks.user.create.after` inserts the `customer_account` row.
- `trustedOrigins: [ONLINE_STORE_URL, DASHBOARD_URL]`.
- Better Auth's own rate limiter (memory), with its IP header settings matching `TRUST_PROXY_HOPS`. Our `rateLimit` interceptor doesn't cover `/api/auth`.

Auth emails are sent from the OTP callback directly (not awaited, failures logged), with templates next to the other emails. The locale comes from the request's `accept-language`, so `resolveSupportedLocale` moves out of `base.ts`.

`AppContext.auth` becomes the Better Auth instance; route modules `import type` it. The `AuthProvider` interface, the Clerk adapter and `noUsersAuthProvider` are deleted: sign-in works locally with no configuration.

### Mounting

`"/api/auth/*"` is a plain Bun route in `index.ts` calling `auth.handler(request)`, next to the webhooks (an AGENTS.md exception). The rest-rpc `cors` interceptor doesn't run there, so the route adds its own CORS headers and exposes `set-auth-token`.

### Request auth

`resolveAuthContext` calls `auth.api.getSession({ headers })`, then loads the user with `customerAccount` and `adminAccount` in one query. `AuthContext.clerkId` becomes `userId`. On-demand user creation and its race handling go away.

Guest orders are no longer linked to accounts by email. See `guest-order-access.md`.

### Routes

- `user.exportData`: email and name from the user row.
- `account.delete`: a `customerTxRoute`; anonymizing orders and deleting the user (sessions and accounts cascade) is one transaction.
- `account.setInitialPassword`: `auth.api.setPassword`, for Google-only users.
- `customers.getAll`: joins `user` instead of calling Clerk.
- `admins.grant`: takes an email, looked up locally.
- `auth.getSession` (dashboard): may also return name and email.
- `scripts/grantAdmin.ts`: a plain query by email.

### Admin role

The existing `admin_account` table, granted through the rest-rpc route. Not Better Auth's admin plugin, whose endpoints would bypass rest-rpc and the admin action log.

### Config

`BETTER_AUTH_SECRET` (required outside development, fixed fallback in development), `BETTER_AUTH_URL` (the backend's public URL), optional `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`. All `CLERK_*` variables go, in every workspace.

## Store

- `features/auth/clerk.tsx` becomes `features/auth/authClient.ts`: `createAuthClient` with `emailOTPClient()`, storing `set-auth-token` and sending it as a bearer token. A small `useAuthState()` over `useSession()` gives the existing call sites `isLoaded`, `isSignedIn` and `user`.
- `ApiClientProvider` reads the same token.
- Sign-in, sign-up and reset flows are rewritten on `signIn.email`, `signUp.email` and the email OTP methods. Clerk's "client trust" step is dropped.
- Google uses the ID-token flow: the Google Identity Services button returns an ID token and the store calls `signIn.social({ provider: "google", idToken })`. A plain fetch, so `set-auth-token` arrives normally; `/sso-callback` is deleted. The button is hidden without `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. (Redirect OAuth would leave the session cookie on the backend's origin.)
- Account page: `updateUser`, `changePassword`, password presence from `listAccounts()`; deletion calls our route, then `signOut()`.
- The session token lives in `localStorage`. Unlike Clerk's short-lived JWTs, it is valid for its whole lifetime (7 days, sliding).

## Dashboard

- The same kind of auth client replaces `ClerkProvider`.
- Login page: `signIn.email`, then the existing `auth.getSession` admin check; no second-factor branch.
- Guard and header use `useSession` / `signOut`.
- Profile: a small card (name, email, change password) replaces `<UserProfile />`.
- Grant admin takes an email.

## Tests

Factories create `user` and `session` rows; integration tests send a real bearer token instead of stubbing `auth`, which also covers `resolveAuthContext`. New tests: sign-up creates the customer account, account deletion removes sessions.

## Slices

1. Backend: schema, `createAuth`, mount, `resolveAuthContext`, routes, tests.
2. Dashboard.
3. Store.
4. Remove Clerk packages and env vars; update AGENTS.md and the roadmap.

## Before starting

- Spike Better Auth's Drizzle adapter against Drizzle `1.0.0-rc.6`.
- Open: one `name` field, or `firstName` / `lastName` as additional fields. Checkout prefill currently uses the first name only.
