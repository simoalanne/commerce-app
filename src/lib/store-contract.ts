import { extractContract } from "@better-rest/core";

import { storeRouter } from "@/server/routers.ts";

/** Runs at build time: the store's routes as plain data, without server code. */
export const getStoreContract = () => extractContract(storeRouter);
