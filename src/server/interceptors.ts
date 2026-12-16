import { errorResponse, interceptor, onError, RouteError } from "@better-rest/server";

import { logger } from "./logger.ts";

/**
 * Sends thrown errors as responses, so the interceptors before it see them.
 */
export const sendErrors = interceptor(({ next }) => next().catch(errorResponse));

const describeError = (error: unknown) =>
  error instanceof Error ? (error.stack ?? error.message) : JSON.stringify(error);

export const reportError = (error: unknown) => {
  if (error instanceof RouteError && error.status < 500) return;

  logger.error(describeError(error), {
    tag: "unexpected-error",
    ...(error instanceof Error && error.cause ? { cause: describeError(error.cause) } : {}),
  });
};

/** Reports unexpected errors, after `sendErrors` is out of the way. */
export const reportErrors = onError(reportError);
