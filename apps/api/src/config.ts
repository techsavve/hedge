import { z } from "zod";

const bool = z.enum(["true", "false", "1", "0"]).transform((v) => v === "true" || v === "1");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(8080),
  DATABASE_URL: z.string().min(1),
  /** Public URL of the web app; invite links point here. */
  WEB_URL: z.string().url().default("http://localhost:3000"),
  /** 32 random bytes, base64. Encrypts stored MetaTrader passwords. `openssl rand -base64 32` */
  ENCRYPTION_KEY: z
    .string()
    .refine((v) => Buffer.from(v, "base64").length === 32, "must be 32 bytes, base64-encoded (openssl rand -base64 32)"),
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(14),
  INVITE_TTL_HOURS: z.coerce.number().int().positive().default(168),
  /** How long a password reset link works. */
  RESET_TTL_MINUTES: z.coerce.number().int().positive().default(60),
  COOKIE_SECURE: bool.optional(),
  /** smtp(s)://user:pass@host:port — unset: emails are printed in development, skipped in production. */
  SMTP_URL: z.string().optional(),
  MAIL_FROM: z.string().default("Hedge <no-reply@localhost>"),
  COMPANY_NAME: z.string().default("CIS Holdings"),
  ACCOUNT_CODE_PREFIX: z.string().default("CIS-P"),
  /** Number of reverse proxies in front of the API (for client IPs in rate limits). */
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

export type Config = z.infer<typeof schema> & { cookieSecure: boolean };

/** Read and validate configuration once, at startup. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`invalid configuration:\n${lines}`);
  }
  const c = parsed.data;
  return { ...c, cookieSecure: c.COOKIE_SECURE ?? c.NODE_ENV === "production" };
}
