/** Ports and adapters for outside systems. */
export type { Mailer, MailMessage } from "./mailer/port.ts";
export { createSmtpMailer } from "./mailer/smtp.ts";
export { createConsoleMailer } from "./mailer/console.ts";
export { createFakeMailer } from "./mailer/fake.ts";
