import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";

import * as z from "zod";

import { signValue, verifySignedValue } from "@/server/signing.ts";

import type { ObjectStorage, PutObjectInput } from "./storage.ts";

export const filesystemStoragePathPrefix = "/storage/";

const UPLOAD_VALID_MS = 15 * 60 * 1000;
const uploadPurpose = "storage-upload";

const ObjectMeta = z.object({ contentType: z.string(), cacheControl: z.string().optional() });
const UploadGrant = z.object({
  objectKey: z.string(),
  contentType: z.string(),
  contentLength: z.int(),
  expiresAt: z.int(),
});

/**
 * Objects are files under `rootDir`, served by the app itself. Uploads need a
 * signed URL, as with a real object store.
 */
export const createFilesystemStorage = ({
  rootDir,
  publicBaseUrl,
  secret,
}: {
  rootDir: string;
  publicBaseUrl: string;
  secret: string;
}): ObjectStorage => {
  const root = resolve(rootDir);
  const baseUrl = new URL(filesystemStoragePathPrefix, publicBaseUrl).toString();

  const pathFor = (objectKey: string) => {
    const path = resolve(root, objectKey);
    if (!path.startsWith(root + sep)) throw new Error(`Invalid object key: ${objectKey}`);
    return path;
  };
  const getPublicUrl = (objectKey: string) => new URL(objectKey, baseUrl).toString();
  const objectExists = (objectKey: string) =>
    stat(pathFor(objectKey)).then(
      () => true,
      () => false,
    );
  const putObject = async ({ objectKey, body, contentType, cacheControl }: PutObjectInput) => {
    const path = pathFor(objectKey);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);
    await writeFile(`${path}.meta.json`, JSON.stringify({ contentType, cacheControl }));
  };

  const serve = async (objectKey: string) => {
    if (objectKey.endsWith(".meta.json") || !(await objectExists(objectKey))) {
      return new Response("Not Found", { status: 404 });
    }
    const path = pathFor(objectKey);
    const meta = ObjectMeta.parse(JSON.parse(await readFile(`${path}.meta.json`, "utf8")));
    return new Response(new Uint8Array(await readFile(path)), {
      headers: {
        "content-type": meta.contentType,
        "cache-control": meta.cacheControl ?? "public, max-age=3600",
        // Uploaded files are data: never run them as part of the site.
        "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        "x-content-type-options": "nosniff",
      },
    });
  };

  const accept = async (objectKey: string, request: Request, url: URL) => {
    const grant = verifySignedValue(
      secret,
      uploadPurpose,
      url.searchParams.get("grant"),
      UploadGrant,
    );
    const body = new Uint8Array(await request.arrayBuffer());
    if (
      !grant ||
      grant.objectKey !== objectKey ||
      grant.expiresAt < Date.now() ||
      grant.contentType !== request.headers.get("content-type") ||
      grant.contentLength !== body.byteLength
    ) {
      return new Response("Forbidden", { status: 403 });
    }
    await putObject({ objectKey, body, contentType: grant.contentType });
    return new Response(null, { status: 200 });
  };

  return {
    getPublicUrl,
    objectExists,
    putObject,

    getPresignedUrl: async ({ contentType, contentLength }) => {
      const objectKey = `images/${randomUUID()}`;
      const publicUrl = getPublicUrl(objectKey);
      const uploadUrl = new URL(publicUrl);
      uploadUrl.searchParams.set(
        "grant",
        signValue(secret, uploadPurpose, {
          objectKey,
          contentType,
          contentLength,
          expiresAt: Date.now() + UPLOAD_VALID_MS,
        }),
      );

      return {
        objectKey,
        uploadUrl: uploadUrl.toString(),
        publicUrl,
        uploadMethod: "PUT",
        uploadHeaders: { "Content-Type": contentType },
      };
    },

    deleteObject: async (objectKey) => {
      const path = pathFor(objectKey);
      await rm(path, { force: true });
      await rm(`${path}.meta.json`, { force: true });
    },

    handleRequest: async (request) => {
      const url = new URL(request.url);
      const objectKey = decodeURIComponent(url.pathname.slice(filesystemStoragePathPrefix.length));
      try {
        pathFor(objectKey);
      } catch {
        return new Response("Not Found", { status: 404 });
      }

      if (request.method === "GET" || request.method === "HEAD") return serve(objectKey);
      if (request.method === "PUT") return accept(objectKey, request, url);
      return new Response("Method Not Allowed", { status: 405 });
    },
  };
};
