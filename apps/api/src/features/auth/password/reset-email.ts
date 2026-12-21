import type { MailMessage } from "@hedge/infra";
import { escape } from "../../admin/users/invite-email.ts";

export function resetEmail(input: {
  to: string;
  name: string;
  company: string;
  url: string;
  expiresAt: Date;
  /** Name of the admin who sent the link; unset when the user asked for it. */
  requestedBy?: string;
}): MailMessage {
  const expires = input.expiresAt.toUTCString();
  const subject = `Reset your ${input.company} password`;
  const why = input.requestedBy
    ? `${input.requestedBy} sent you a link to reset your password for the ${input.company} dashboard.`
    : `Someone asked to reset the password for your ${input.company} dashboard account.`;
  const ignore = input.requestedBy
    ? `If you did not expect this, you can ignore this email: your password stays the same.`
    : `If you did not ask for this, you can ignore this email: your password stays the same.`;
  const text = [
    `Hi ${input.name},`,
    ``,
    why,
    ``,
    `Choose a new password:`,
    input.url,
    ``,
    `This link works once and expires ${expires}.`,
    ignore,
  ].join("\n");
  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#111;max-width:520px;margin:0 auto;padding:24px">
<p>Hi ${escape(input.name)},</p>
<p>${escape(why)}</p>
<p><a href="${escape(input.url)}" style="display:inline-block;background:#111;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Choose a new password</a></p>
<p style="color:#555;font-size:13px">This link works once and expires ${escape(expires)}.<br>${escape(ignore)}</p>
</body></html>`;
  return { to: input.to, subject, text, html };
}
