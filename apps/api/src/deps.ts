import type { Pool } from "@hedge/db";
import type { Mailer } from "@hedge/infra";
import type { Config } from "./config.ts";
import type { Logger } from "./lib/logger.ts";

/** Everything a feature needs from the outside, passed in so tests can swap it. */
export interface Deps {
  config: Config;
  db: Pool;
  /** null when email is not configured: invite links are then only shown to the admin. */
  mailer: Mailer | null;
  log: Logger;
}
