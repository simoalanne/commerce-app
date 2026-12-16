import { randomUUID } from "node:crypto";

import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { logger } from "@/server/logger.ts";

import type { ObjectStorage } from "./storage.ts";

const uploadUrlExpiresInSeconds = 15 * 60;

type R2Config = {
  accountId: string;
  accessKeyId: string;
  bucket: string;
  publicBaseUrl: string;
  secretAccessKey: string;
};

const ensureTrailingSlash = (value: string) => (value.endsWith("/") ? value : `${value}/`);

const createObjectKey = () => `images/${randomUUID()}`;

export const createR2Storage = ({
  accountId,
  accessKeyId,
  bucket,
  publicBaseUrl,
  secretAccessKey,
}: R2Config): ObjectStorage => {
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  const getPublicUrl = (objectKey: string) =>
    new URL(objectKey, ensureTrailingSlash(publicBaseUrl)).toString();

  return {
    getPublicUrl,

    getPresignedUrl: async ({ contentLength, contentType }) => {
      const objectKey = createObjectKey();
      const uploadUrl = await getSignedUrl(
        client,
        new PutObjectCommand({
          Bucket: bucket,
          Key: objectKey,
          ContentType: contentType,
          ContentLength: contentLength,
        }),
        { expiresIn: uploadUrlExpiresInSeconds },
      );

      return {
        objectKey,
        uploadUrl,
        publicUrl: getPublicUrl(objectKey),
        uploadMethod: "PUT",
        uploadHeaders: { "Content-Type": contentType },
      };
    },

    putObject: async ({ objectKey, body, contentType, cacheControl }) => {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: objectKey,
          Body: body,
          ContentType: contentType,
          CacheControl: cacheControl,
        }),
      );
    },

    objectExists: async (objectKey) => {
      try {
        await client.send(new HeadObjectCommand({ Bucket: bucket, Key: objectKey }));
        return true;
      } catch (error) {
        if (
          error instanceof S3ServiceException &&
          (error.$metadata.httpStatusCode === 404 || error.name === "NotFound")
        ) {
          return false;
        }
        throw error;
      }
    },

    deleteObject: async (objectKey) => {
      try {
        await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: objectKey }));
      } catch (error) {
        logger.warn("Failed to delete R2 object", { objectKey, error: String(error) });
        throw new Error("Failed to delete object from storage", { cause: error });
      }
    },
  };
};
