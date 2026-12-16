import { getRequestHeader } from "@tanstack/react-start/server";

import { api } from "./api.ts";

const forwardedHeaders = ["cookie", "accept-language"];

/**
 * Calls the API without a network request, as the visitor whose page is being
 * rendered. Their address comes along in the request context.
 */
export const fetchInProcess = (request: Request) => {
  for (const name of forwardedHeaders) {
    const value = getRequestHeader(name);
    if (value && !request.headers.has(name)) request.headers.set(name, value);
  }
  return api.fetch(request);
};
