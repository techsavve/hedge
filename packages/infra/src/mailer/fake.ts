import type { Mailer, MailMessage } from "./port.ts";

/** Test adapter: keeps every message in memory. */
export function createFakeMailer(): Mailer & { sent: MailMessage[]; failNext: boolean } {
  const mailer = {
    kind: "fake" as const,
    sent: [] as MailMessage[],
    failNext: false,
    async send(m: MailMessage) {
      if (mailer.failNext) {
        mailer.failNext = false;
        throw new Error("fake mailer failure");
      }
      mailer.sent.push(m);
    },
  };
  return mailer;
}
