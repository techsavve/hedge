import type { ErrorRequestHandler, RequestHandler } from "express";
import type { Logger } from "../lib/logger.ts";
import { HttpError } from "../lib/http.ts";
import { safeUrl } from "../lib/logger.ts";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: "not_found", message: "not found" } });
};

/** Client errors keep their message; anything else is logged and becomes a bare 500. */
export function errorHandler(log: Logger): ErrorRequestHandler {
  return (err, req, res, _next) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: { code: err.code, message: err.message } });
      return;
    }
    // body-parser errors (bad JSON, too large) carry a status.
    const status = typeof err?.status === "number" && err.status < 500 ? err.status : 500;
    if (status < 500) {
      res.status(status).json({ error: { code: "bad_request", message: status === 413 ? "request body too large" : "invalid request body" } });
      return;
    }
    log.error({ err: { message: String(err?.message ?? err), stack: err?.stack }, path: safeUrl(req.originalUrl) }, "unhandled error");
    res.status(500).json({ error: { code: "internal", message: "something went wrong" } });
  };
}

/** One log line per request: method, path (tokens stripped), status, duration. */
export function requestLog(log: Logger): RequestHandler {
  return (req, res, next) => {
    const start = process.hrtime.bigint();
    res.on("finish", () => {
      if (req.path === "/healthz") return;
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      log.info({ method: req.method, path: safeUrl(req.originalUrl), status: res.statusCode, ms: Math.round(ms) }, "request");
    });
    next();
  };
}
