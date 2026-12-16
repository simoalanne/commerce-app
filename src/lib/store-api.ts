import { createClient, type InferClientResponse } from "@better-rest/core";
import { createTanstackQueryUtils } from "@better-rest/tanstack-query";
import { createIsomorphicFn } from "@tanstack/react-start";

import { fetchInProcess } from "@/server/fetch-in-process.ts";

import { getStoreContract } from "./store-contract.ts" with { type: "macro" };

const contract = getStoreContract();

const createStoreClient = createIsomorphicFn()
  .server(() => createClient(contract, { origin: "http://in-process", fetch: fetchInProcess }))
  .client(() => createClient(contract));

/** The store's API: HTTP in the browser, a function call while rendering on the server. */
export const storeClient = createStoreClient();
export const storeApi = createTanstackQueryUtils(storeClient, { prefix: ["store"] });

type Responses = InferClientResponse<typeof storeClient>;

export type ProductSummary = Responses["products"]["list"]["body"]["items"][number];
export type ProductDetail = Responses["products"]["getBySlug"]["body"];
export type StoreSettings = Responses["settings"]["get"]["body"];
export type Order = Responses["orders"]["getById"]["body"];
