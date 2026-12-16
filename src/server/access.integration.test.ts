import { RouteError } from "@better-rest/server";

import { createAdminUser } from "@/server/testing/admin.ts";
import { createUser } from "@/server/testing/factories.ts";
import { createAdminClient, createStoreClient } from "@/server/testing/test-client.ts";

import { adminRouter, storeRouter } from "./routers.ts";

const statusOf = (call: Promise<unknown>) =>
  call.then(
    () => 200,
    (error: unknown) => (error instanceof RouteError ? error.status : 500),
  );

type RouteNode = {
  "~betterrest"?: { method: string; path: string; meta?: { access?: string } };
};

const listRoutes = (node: object): NonNullable<RouteNode["~betterrest"]>[] =>
  "~betterrest" in node
    ? [(node as Required<RouteNode>)["~betterrest"]]
    : Object.values(node).flatMap(listRoutes);

describe("route access", () => {
  it("rejects strangers and customers from admin routes", async () => {
    const user = await createUser();

    expect(await statusOf(createAdminClient().orders.getAll())).toBe(401);
    expect(await statusOf(createAdminClient({ userId: user.id }).orders.getAll())).toBe(403);
  });

  it("lets admins in", async () => {
    const { userId } = await createAdminUser();

    expect(await statusOf(createAdminClient({ userId }).orders.getAll())).toBe(200);
  });

  it("keeps customer routes to signed-in users, with an account made on first use", async () => {
    const user = await createUser();

    expect(await statusOf(createStoreClient().account.getSavedCart())).toBe(401);
    const { body } = await createStoreClient({ userId: user.id }).account.getPreferences();
    expect(body).toEqual({ preferredLocale: "en" });
  });

  // Making an admin route public has to be deliberate, so this names the rule.
  it("opens no admin route, and says who may call every store route", () => {
    expect(listRoutes(adminRouter).filter((route) => route.meta?.access)).toEqual([]);
    expect(listRoutes(storeRouter).filter((route) => !route.meta?.access)).toEqual([]);
  });
});
