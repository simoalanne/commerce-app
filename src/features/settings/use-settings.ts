import { getRouteApi } from "@tanstack/react-router";

const rootRoute = getRouteApi("__root__");

/** The store's settings, loaded once by the root route. */
export const useSettings = () => rootRoute.useLoaderData({ select: (data) => data.settings });
