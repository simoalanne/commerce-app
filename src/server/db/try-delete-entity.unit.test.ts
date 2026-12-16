import tryDeleteEntity from "@/server/db/try-delete-entity.ts";
import { EntityInUse } from "@/server/errors.ts";

describe("tryDeleteEntity", () => {
  it("translates expected foreign key errors into EntityInUse", async () => {
    await expect(
      tryDeleteEntity(async () => {
        throw new Error("Failed query", {
          cause: Object.assign(new Error("violates foreign key constraint"), { code: "23503" }),
        });
      }),
    ).rejects.toBeInstanceOf(EntityInUse);
  });

  it("rethrows unrelated errors unchanged", async () => {
    const originalError = new Error("Unexpected failure");

    await expect(
      tryDeleteEntity(async () => {
        throw originalError;
      }),
    ).rejects.toBe(originalError);
  });
});
