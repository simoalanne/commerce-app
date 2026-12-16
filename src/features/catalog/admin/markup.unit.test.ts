import {
  getCostPriceFromMarkup,
  getExpectedMarkupPercent,
  getMarkupPercent,
  getSalesPriceFromMarkup,
  roundPercent,
} from "./markup.ts";

describe("markup", () => {
  it("suggests a sales price in whole cents", () => {
    expect(getSalesPriceFromMarkup(1000, 25)).toBe(1250);
    expect(getSalesPriceFromMarkup(333, 10)).toBe(366);
    expect(getSalesPriceFromMarkup(1000, 0)).toBe(1000);
  });

  it("derives a cost price from a sales price", () => {
    expect(getCostPriceFromMarkup(1250, 25)).toBe(1000);
    expect(getCostPriceFromMarkup(1000, 0)).toBe(1000);
  });

  it("measures the markup of a price pair", () => {
    expect(getMarkupPercent(1000, 1250)).toBe(25);
    expect(getMarkupPercent(300, 400)).toBe(33.3);
  });

  it("has no markup without a cost price or when selling below cost", () => {
    expect(getMarkupPercent(0, 500)).toBe(0);
    expect(getMarkupPercent(1000, 800)).toBe(0);
  });

  it("rounds percentages to one decimal", () => {
    expect(roundPercent(12.34)).toBe(12.3);
    expect(roundPercent(12.36)).toBe(12.4);
  });

  it("expects the category's markup, else the store's", () => {
    const defaults = {
      defaultMarkupPercent: 20,
      categories: [
        { id: 1, markupPercent: 35 },
        { id: 2, markupPercent: null },
      ],
    };

    expect(getExpectedMarkupPercent(defaults, 1)).toBe(35);
    expect(getExpectedMarkupPercent(defaults, 2)).toBe(20);
    expect(getExpectedMarkupPercent(defaults, null)).toBe(20);
    expect(getExpectedMarkupPercent(defaults, 99)).toBe(20);
  });
});
