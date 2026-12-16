import { extractContract } from "@better-rest/core";

import { adminRouter } from "@/server/routers.ts";

/** Runs at build time: the admin's routes as plain data, without server code. */
export const getAdminContract = () => extractContract(adminRouter);
