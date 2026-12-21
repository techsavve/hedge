export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Sends email. Adapters: smtp (production), console (local dev), fake (tests). */
export interface Mailer {
  readonly kind: "smtp" | "console" | "fake";
  send(message: MailMessage): Promise<void>;
}
