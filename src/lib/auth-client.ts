import { createAuthClient } from "better-auth/client";

/** Sign-in and sign-out. Who is signed in comes from the admin API's session route. */
export const authClient = createAuthClient({ basePath: "/api/auth" });
