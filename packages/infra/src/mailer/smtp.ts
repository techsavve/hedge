import nodemailer from "nodemailer";
import type { Mailer, MailMessage } from "./port.ts";

/** SMTP adapter. `url` is e.g. smtps://user:pass@smtp.example.com:465 */
export function createSmtpMailer(url: string, from: string): Mailer {
  const transport = nodemailer.createTransport(url);
  return {
    kind: "smtp",
    async send(m: MailMessage) {
      await transport.sendMail({ from, to: m.to, subject: m.subject, text: m.text, html: m.html });
    },
  };
}
