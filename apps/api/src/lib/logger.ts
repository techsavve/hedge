import { pino } from "pino";

export type Logger = pino.Logger;

/** Structured JSON logs. Never log secrets, tokens, passwords or personal data. */
export function createLogger(level: string): Logger {
  return pino({ level, base: undefined });
}

/** Strip one-time tokens and query strings out of a URL before it is logged. */
export const safeUrl = (url: string): string =>
  url
    .replace(/(\/auth\/invite\/)[^/?#]+/, "$1:token")
    .replace(/(\/auth\/password\/reset\/)[^/?#]+/, "$1:token")
    .split("?")[0]!;
