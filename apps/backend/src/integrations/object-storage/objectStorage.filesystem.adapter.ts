import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";

import type {
  GetPresignedUrlInput,
  GetPresignedUrlResult,
  ObjectStorageProvider,
  PutObjectInput,
} from "./objectStorage.provider.ts";

// Matches the "/storage/*" route key below.
const filesystemStoragePathPrefix = "/storage/";

type ObjectMeta = { contentType: string; cacheControl?: string };

/**
 * Local development storage: objects are files under `rootDir`, served and
 * uploaded through the backend's own `/storage/*` routes.
 */
export class FilesystemObjectStorageProvider implements ObjectStorageProvider {
  private readonly rootDir: string;
  private readonly baseUrl: string;

  constructor({ rootDir, publicBaseUrl }: { rootDir: string; publicBaseUrl: string }) {
    this.rootDir = resolve(rootDir);
    this.baseUrl = new URL(filesystemStoragePathPrefix, publicBaseUrl).toString();
  }

  private pathFor(objectKey: string) {
    const path = resolve(this.rootDir, objectKey);
    if (!path.startsWith(this.rootDir + sep)) {
      throw new Error(`Invalid object key: ${objectKey}`);
    }
    return path;
  }

  async getPresignedUrl({ contentType }: GetPresignedUrlInput): Promise<GetPresignedUrlResult> {
    const objectKey = `images/${randomUUID()}`;
    const url = this.getPublicUrl(objectKey);

    return {
      objectKey,
      uploadUrl: url,
      publicUrl: url,
      uploadMethod: "PUT",
      uploadHeaders: { "Content-Type": contentType },
    };
  }

  getPublicUrl(objectKey: string): string {
    return new URL(objectKey, this.baseUrl).toString();
  }

  async putObject({ objectKey, body, contentType, cacheControl }: PutObjectInput): Promise<void> {
    const path = this.pathFor(objectKey);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);
    await writeFile(`${path}.meta.json`, JSON.stringify({ contentType, cacheControl }));
  }

  async objectExists(objectKey: string): Promise<boolean> {
    return stat(this.pathFor(objectKey)).then(
      () => true,
      () => false,
    );
  }

  async deleteObject(objectKey: string): Promise<void> {
    const path = this.pathFor(objectKey);
    await rm(path, { force: true });
    await rm(`${path}.meta.json`, { force: true });
  }

  /** Bun routes serving and accepting objects, mounted beside the API. */
  routes(): Record<
    string,
    Record<"OPTIONS" | "GET" | "PUT", (request: Request) => Promise<Response>>
  > {
    const corsHeaders = {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET,PUT",
      "access-control-allow-headers": "content-type",
    };

    const objectKeyOf = (request: Request) =>
      decodeURIComponent(new URL(request.url).pathname.slice(filesystemStoragePathPrefix.length));

    return {
      "/storage/*": {
        OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders }),

        GET: async (request: Request) => {
          let path: string;
          try {
            path = this.pathFor(objectKeyOf(request));
          } catch {
            return new Response("Not Found", { status: 404 });
          }
          if (!(await this.objectExists(objectKeyOf(request)))) {
            return new Response("Not Found", { status: 404 });
          }
          const meta = JSON.parse(await readFile(`${path}.meta.json`, "utf8")) as ObjectMeta;
          return new Response(await readFile(path), {
            headers: {
              ...corsHeaders,
              "content-type": meta.contentType,
              ...(meta.cacheControl ? { "cache-control": meta.cacheControl } : {}),
            },
          });
        },

        PUT: async (request: Request) => {
          const objectKey = objectKeyOf(request);
          try {
            this.pathFor(objectKey);
          } catch {
            return new Response("Not Found", { status: 404, headers: corsHeaders });
          }
          await this.putObject({
            objectKey,
            body: new Uint8Array(await request.arrayBuffer()),
            contentType: request.headers.get("content-type") ?? "application/octet-stream",
          });
          return new Response(null, { status: 200, headers: corsHeaders });
        },
      },
    };
  }
}
