import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createFilesystemStorage } from "./filesystem.ts";

let rootDir: string;
beforeAll(async () => {
  rootDir = await mkdtemp(join(tmpdir(), "storage-test-"));
});
afterAll(() => rm(rootDir, { recursive: true, force: true }));

const create = () => {
  const storage = createFilesystemStorage({
    rootDir,
    publicBaseUrl: "http://localhost:3000",
    secret: "secret",
  });
  const request = (url: string, init?: RequestInit) => {
    if (!storage.handleRequest) throw new Error("filesystem storage serves its own objects");
    return storage.handleRequest(new Request(url, init));
  };
  return { storage, request };
};

const body = new TextEncoder().encode("image bytes");
const headers = { "content-type": "image/png" };

describe("filesystem storage", () => {
  it("accepts an upload with its signed URL and serves it", async () => {
    const { storage, request } = create();
    const upload = await storage.getPresignedUrl({
      contentType: "image/png",
      contentLength: body.byteLength,
    });

    expect((await request(upload.uploadUrl, { method: "PUT", headers, body })).status).toBe(200);

    const served = await request(upload.publicUrl);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(await served.text()).toBe("image bytes");
  });

  it("rejects uploads without a grant, with another size or to another key", async () => {
    const { storage, request } = create();
    const upload = await storage.getPresignedUrl({
      contentType: "image/png",
      contentLength: body.byteLength + 1,
    });
    const otherKey = upload.uploadUrl.replace(upload.objectKey, "images/other");

    for (const url of [upload.publicUrl, upload.uploadUrl, otherKey]) {
      expect((await request(url, { method: "PUT", headers, body })).status).toBe(403);
    }
  });

  it("does not leave its folder", async () => {
    const { request } = create();

    expect((await request("http://localhost:3000/storage/%2e%2e%2fsecret")).status).toBe(404);
  });
});
