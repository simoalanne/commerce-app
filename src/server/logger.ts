import winston from "winston";

import { requestContext } from "./request-context.ts";

const format = winston.format.printf((info) => {
  const { level, message, stack, timestamp, ...details } = info;
  const requestId = requestContext.getStore()?.requestId;
  return [
    `${String(timestamp)} ${level}${requestId ? ` [${requestId}]` : ""} ${String(message)}`,
    ...(Object.keys(details).length > 0 ? [JSON.stringify(details)] : []),
    ...(typeof stack === "string" ? [stack] : []),
  ].join("\n  ");
});

// The composition root sets the level: this module is imported by route
// modules, which must not read the environment.
export const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.errors({ stack: true }),
    winston.format.timestamp(),
    format,
  ),
  transports: [new winston.transports.Console()],
});
