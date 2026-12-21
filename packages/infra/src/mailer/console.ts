import type { Mailer, MailMessage } from "./port.ts";

/**
 * Local development only: prints the message instead of sending it, so invite
 * links can be followed without an SMTP server. Never use in production — the
 * body contains one-time links.
 */
export function createConsoleMailer(write: (line: string) => void = (l) => process.stdout.write(l + "\n")): Mailer {
  return {
    kind: "console",
    async send(m: MailMessage) {
      write(`\n──── email (not sent: SMTP_URL unset) ────\nTo: ${m.to}\nSubject: ${m.subject}\n\n${m.text}\n─────────────────────────────────────────\n`);
    },
  };
}
