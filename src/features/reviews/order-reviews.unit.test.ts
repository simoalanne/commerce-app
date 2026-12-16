import { call } from "@better-rest/server";

import { storeRouter } from "@/server/routers.ts";
import { createTestContext } from "@/server/testing/test-context.ts";

// Request validation runs before the handler, so these need no database.
describe("orderReviews.saveByOrder request validation", () => {
  const review = {
    rating: 5,
    comment: null,
    showReviewerName: false,
    objectKey: null,
  };
  const save = (reviews: unknown) =>
    call(storeRouter.orderReviews.saveByOrder, {
      params: { orderId: 1 },
      body: { reviews: reviews as never },
      context: createTestContext(),
    });

  it("rejects duplicate product reviews", async () => {
    await expect(
      save([
        { kind: "PRODUCT", productId: 1, review },
        { kind: "PRODUCT", productId: 1, review },
      ]),
    ).rejects.toMatchObject({ code: "REQUEST_VALIDATION_FAILED" });
  });

  it("rejects an image without a comment", async () => {
    await expect(
      save([
        {
          kind: "STORE_EXPERIENCE",
          review: { ...review, objectKey: "image.jpg" },
        },
      ]),
    ).rejects.toMatchObject({ code: "REQUEST_VALIDATION_FAILED" });
  });
});
