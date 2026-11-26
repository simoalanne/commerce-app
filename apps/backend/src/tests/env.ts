import { inject } from "vitest";

// The first setup file, so it runs before anything imports config.ts.
process.env.DATABASE_URL = inject("databaseUrl");
