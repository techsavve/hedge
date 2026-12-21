import express, { type Express } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import type { Deps } from "./deps.ts";
import { usersRouter } from "./features/admin/users/index.ts";
import { inviteRouter } from "./features/auth/invite/index.ts";
import { passwordRouter } from "./features/auth/password/index.ts";
import { sessionRouter } from "./features/auth/session/index.ts";
import { evaluationsRouter } from "./features/sop/evaluations/index.ts";
import { rulesRouter } from "./features/sop/rules/index.ts";
import { mtAccountsRouter } from "./features/trading/mt-accounts/index.ts";
import { errorHandler, notFound, requestLog } from "./middleware/error.ts";

/** Builds the HTTP app. Every route is mounted at the URL matching its feature folder. */
export function createApp(deps: Deps): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", deps.config.TRUST_PROXY);

  // Liveness: fast, no database.
  app.get("/healthz", (_req, res) => {
    res.json({ status: "ok" });
  });
  // Readiness: can we reach Postgres?
  app.get("/readyz", async (_req, res) => {
    try {
      await deps.db.query("SELECT 1");
      res.json({ status: "ready" });
    } catch {
      res.status(503).json({ status: "unavailable" });
    }
  });

  app.use(helmet());
  app.use(requestLog(deps.log));
  app.use(express.json({ limit: "1mb" }));
  app.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  const authLimit = rateLimit({
    windowMs: 15 * 60_000,
    limit: deps.config.NODE_ENV === "test" ? 1000 : 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: (req) => req.method === "GET" || req.method === "DELETE",
    handler: (_req, res) => {
      res.status(429).json({ error: { code: "rate_limited", message: "too many attempts — wait a few minutes and try again" } });
    },
  });

  app.use("/auth/session", authLimit, sessionRouter(deps));
  app.use("/auth/invite", authLimit, inviteRouter(deps));
  app.use("/auth/password", authLimit, passwordRouter(deps));
  app.use("/admin/users", usersRouter(deps));
  app.use("/sop/rules", rulesRouter(deps));
  app.use("/sop/evaluations", evaluationsRouter(deps));
  app.use("/trading/mt-accounts", mtAccountsRouter(deps));

  app.use(notFound);
  app.use(errorHandler(deps.log));
  return app;
}
