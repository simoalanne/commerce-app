import { countFilters, ProductListUrl, toggleSlug } from "./product-list-url.ts";

describe("product list address", () => {
  it("ignores values that make no sense", () => {
    expect(
      ProductListUrl.parse({
        category: "a,,b",
        min: -1,
        max: "x",
        sort: "odd",
        stock: "no",
        page: 0,
      }),
    ).toEqual({ page: 1 });
  });

  it("adds and removes slugs", () => {
    expect(toggleSlug(undefined, "pantry")).toBe("pantry");
    expect(toggleSlug("pantry", "drinks")).toBe("pantry,drinks");
    expect(toggleSlug("pantry,drinks", "pantry")).toBe("drinks");
    expect(toggleSlug("drinks", "drinks")).toBeUndefined();
  });

  it("counts a price range as one filter", () => {
    expect(countFilters({ category: "a,b", min: 5, max: 10, stock: true, page: 1 })).toBe(4);
  });
});
