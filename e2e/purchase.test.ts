import { expect, test } from "@playwright/test";

import { adminCredentials } from "./admin-credentials.ts";

test("a guest buys a product, and an admin refunds it", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  // Find a product by searching.
  await page.goto("/");
  await page.getByRole("button", { name: "Search products" }).click();
  await page.getByRole("combobox", { name: "Search the store" }).fill("honey");
  await page.getByRole("option", { name: "Wildflower Honey" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Wildflower Honey" })).toBeVisible();

  // Put two in the cart.
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  const cart = page.getByRole("dialog", { name: "Cart" });
  await expect(cart.getByText("€23.80")).toBeVisible();
  await cart.getByRole("link", { name: "Go to checkout" }).click();

  // The demo fills in the form; a promotion code lowers the price.
  await expect(page.getByLabel("First name")).toHaveValue("Ada");
  await page.getByLabel("Promotion code").fill("welcome10");
  await page.getByRole("button", { name: "Apply" }).click();
  const payButton = page.getByRole("button", { name: "Pay €21.42" });

  // Cancel the first payment: the form is kept, and paying again makes a new order.
  await payButton.click();
  const canceledOrder = await page.getByText(/^Order \d+/).innerText();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("The payment was canceled.")).toBeVisible();

  // Pay, reported twice by the provider.
  await payButton.click();
  await expect(page.getByText(/^Order \d+/)).not.toHaveText(canceledOrder);
  await page.getByRole("button", { name: "Pay, reported twice" }).click();
  await expect(page.getByRole("heading", { name: "Thank you for your order" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open cart, empty" })).toBeVisible();
  const orderUrl = page.url();
  const orderId = orderUrl.split("/").at(-1);

  // The receipt downloads.
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Receipt (PDF)" }).click();
  expect((await download).suggestedFilename()).toBe(`receipt-${orderId}.pdf`);

  // Another browser cannot open the order.
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(orderUrl);
  await expect(stranger.getByText("Order not found")).toBeVisible();

  // An admin signs in and refunds it.
  await page.goto("/admin");
  await page.getByLabel("Email").fill(adminCredentials.email);
  await page.getByLabel("Password").fill(adminCredentials.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("link", { name: "Orders" }).click();
  const row = page.getByRole("row").filter({ hasText: `#${orderId}` });
  await row.getByRole("button", { name: `Open actions for order #${orderId}` }).click();
  await page.getByRole("menuitem", { name: "Refund", exact: true }).click();
  const refund = page.getByRole("dialog", { name: `Refund order #${orderId}` });
  await refund.getByRole("button", { name: "Select all remaining" }).click();
  await refund.getByLabel("Refund reason").fill("Arrived damaged");
  await refund.getByLabel("Type REFUND to confirm").fill("REFUND");
  await refund.getByRole("button", { name: "Queue refund request" }).click();
  // A background job settles it.
  await expect(row.getByText("Fully refunded")).toBeVisible({ timeout: 15_000 });

  // The buyer sees the refund and gets its receipt.
  await page.goto(orderUrl);
  await expect(page.getByText("Qty 2, 2 refunded")).toBeVisible();
  await expect(page.getByRole("link", { name: /^Refund receipt/ })).toBeVisible();

  expect(errors).toEqual([]);
});
