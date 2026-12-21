import { createPool, sessionsRepo } from "@hedge/db";
import { createConsoleMailer, createSmtpMailer, type Mailer } from "@hedge/infra";
import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { createLogger } from "./lib/logger.ts";

const config = loadConfig();
const log = createLogger(config.LOG_LEVEL);
const db = createPool(config.DATABASE_URL);

let mailer: Mailer | null = null;
if (config.SMTP_URL) mailer = createSmtpMailer(config.SMTP_URL, config.MAIL_FROM);
else if (config.NODE_ENV !== "production") mailer = createConsoleMailer();
else log.warn("SMTP_URL is not set: invite emails are not sent; admins copy the link instead");

const app = createApp({ config, db, mailer, log });
const server = app.listen(config.PORT, "0.0.0.0", () => log.info({ port: config.PORT, mailer: mailer?.kind ?? "none" }, "listening"));
server.requestTimeout = 30_000;
server.headersTimeout = 10_000;
server.keepAliveTimeout = 65_000;

// Expired sessions are useless; clear them hourly.
const sweep = setInterval(() => {
  sessionsRepo.deleteExpired(db).catch((err) => log.warn({ err: String(err) }, "session sweep failed"));
}, 3_600_000);
sweep.unref();

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    log.info({ signal }, "shutting down");
    clearInterval(sweep);
    server.close(() => {
      db.end().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
