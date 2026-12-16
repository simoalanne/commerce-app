import type { Env } from "@/server/env.ts";

import { createFilesystemStorage } from "./filesystem.ts";
import { createR2Storage } from "./r2.ts";

type PresignedUpload = {
  objectKey: string;
  uploadUrl: string;
  publicUrl: string;
  uploadMethod: "PUT";
  uploadHeaders: Record<string, string>;
};

export type PutObjectInput = {
  objectKey: string;
  body: Uint8Array;
  contentType: string;
  cacheControl?: string;
};

export type ObjectStorage = {
  getPresignedUrl: (input: {
    contentType: string;
    contentLength: number;
  }) => Promise<PresignedUpload>;
  getPublicUrl: (objectKey: string) => string;
  deleteObject: (objectKey: string) => Promise<void>;
  putObject: (input: PutObjectInput) => Promise<void>;
  objectExists: (objectKey: string) => Promise<boolean>;
  /** Serves and accepts objects under /storage/, for storage that does not itself. */
  handleRequest?: (request: Request) => Promise<Response>;
};

export const createStorage = (env: Env): ObjectStorage => {
  if (
    env.STORAGE_PROVIDER === "r2" &&
    env.R2_ACCOUNT_ID &&
    env.R2_ACCESS_KEY_ID &&
    env.R2_SECRET_ACCESS_KEY &&
    env.R2_BUCKET &&
    env.R2_PUBLIC_BASE_URL
  ) {
    return createR2Storage({
      accountId: env.R2_ACCOUNT_ID,
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      bucket: env.R2_BUCKET,
      publicBaseUrl: env.R2_PUBLIC_BASE_URL,
    });
  }
  return createFilesystemStorage({
    rootDir: env.STORAGE_DIR,
    publicBaseUrl: env.PUBLIC_URL,
    secret: env.APP_SECRET,
  });
};
