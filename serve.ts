// Serves the production build: static files from dist/client, everything else
// through the app in dist/server.
import { parseEnv } from "./src/server/env.ts";

const env = parseEnv(process.env);
const { default: app } = (await import("./dist/server/server.js" as string)) as {
  default: { fetch: (request: Request) => Promise<Response> };
};

const clientDir = `${import.meta.dir}/dist/client`;

const serveStatic = async (pathname: string) => {
  if (pathname === "/" || pathname.includes("..")) return null;
  const file = Bun.file(clientDir + pathname);
  if (!(await file.exists())) return null;

  return new Response(file, {
    headers: {
      // Built files have their hash in the name; the rest come from public/.
      "cache-control": pathname.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "public, max-age=3600",
    },
  });
};

const server = Bun.serve({
  port: env.PORT,
  // Bodies are small JSON; uploads to local storage are at most 10 MB.
  maxRequestBodySize: 11 * 1024 * 1024,
  // Streamed assistant replies can pause longer than Bun's default of 10 seconds.
  idleTimeout: 120,
  fetch: async (request, server) => {
    const { pathname } = new URL(request.url);
    if (request.method === "GET" || request.method === "HEAD") {
      const file = await serveStatic(pathname);
      if (file) return file;
    }

    // Replaces anything the client sent under this name.
    request.headers.set("x-socket-address", server.requestIP(request)?.address ?? "");
    return app.fetch(request);
  },
});
console.info(`Listening on ${server.url}`);

const shutdown = async () => {
  await server.stop();
  // Lets running jobs finish. The app started them, so it owns the instance.
  const { __runtime } = globalThis as { __runtime?: Promise<{ stop: () => Promise<void> }> };
  await (await __runtime)?.stop();
  process.exit(0);
};
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
