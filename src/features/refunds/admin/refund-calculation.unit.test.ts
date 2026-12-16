import {
  buildRefundLines,
  isAllRemainingSelected,
  selectAllRemaining,
  setItemSelected,
  setRefundAmount,
  setRefundQuantity,
  sumRefundCents,
  unitsToCents,
} from "./refund-calculation.ts";

const item = { orderItemId: 1, refundableQuantity: 3, refundableAmountCents: 2999 };

describe("refund calculation", () => {
  it("converts units to cents without float drift", () => {
    expect(unitsToCents(19.99)).toBe(1999);
    expect(unitsToCents(0.29)).toBe(29);
  });

  it("prices a quantity at the unit price, capped at what is left", () => {
    expect(setRefundQuantity({}, item, 1000, 2)[1]).toEqual({
      quantity: 2,
      restockQuantity: null,
      amountCents: 2000,
    });
    expect(setRefundQuantity({}, item, 1000, 3)[1]?.amountCents).toBe(2999);
    expect(setRefundQuantity({}, item, 1000, 9)[1]?.quantity).toBe(3);
  });

  it("drops an item when its quantity and amount are zero", () => {
    expect(setRefundQuantity({}, item, 1000, 0)).toEqual({});
    expect(setRefundAmount(setItemSelected({}, item, true), item, 0)).toEqual({});
  });

  it("clamps a typed amount to what is left", () => {
    expect(setRefundAmount({}, item, 99999)[1]?.amountCents).toBe(2999);
  });

  it("selects and clears everything that is left", () => {
    const items = [item, { orderItemId: 2, refundableQuantity: 0, refundableAmountCents: 0 }];
    const all = selectAllRemaining(items);

    expect(Object.keys(all)).toEqual(["1"]);
    expect(isAllRemainingSelected(items, all)).toBe(true);
    expect(isAllRemainingSelected(items, {})).toBe(false);
  });

  it("builds only the lines with an amount and totals them", () => {
    const lines = buildRefundLines([item], setRefundAmount({}, item, 500));

    expect(lines).toEqual([
      { orderItemId: 1, quantity: 0, restockQuantity: null, amountCents: 500 },
    ]);
    expect(sumRefundCents(lines)).toBe(500);
    expect(buildRefundLines([item], {})).toEqual([]);
  });
});
