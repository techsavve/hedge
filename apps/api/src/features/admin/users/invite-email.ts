import type { MailMessage } from "@hedge/infra";

export const escape = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function inviteEmail(input: {
  to: string;
  name: string;
  role: "admin" | "pilot";
  company: string;
  inviter: string;
  url: string;
  expiresAt: Date;
}): MailMessage {
  const what = input.role === "admin" ? "manage the prop desk dashboard" : "view your SOP evaluations and MetaTrader accounts";
  const expires = input.expiresAt.toUTCString();
  const subject = `${input.inviter} invited you to ${input.company}`;
  const text = [
    `Hi ${input.name},`,
    ``,
    `${input.inviter} invited you to the ${input.company} dashboard, where you can ${what}.`,
    ``,
    `Set your password to get started:`,
    input.url,
    ``,
    `This link works once and expires ${expires}.`,
    `If you were not expecting this, you can ignore this email.`,
  ].join("\n");
  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#111;max-width:520px;margin:0 auto;padding:24px">
<p>Hi ${escape(input.name)},</p>
<p>${escape(input.inviter)} invited you to the <strong>${escape(input.company)}</strong> dashboard, where you can ${escape(what)}.</p>
<p><a href="${escape(input.url)}" style="display:inline-block;background:#111;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Set your password</a></p>
<p style="color:#555;font-size:13px">This link works once and expires ${escape(expires)}.<br>If you were not expecting this, you can ignore this email.</p>
</body></html>`;
  return { to: input.to, subject, text, html };
}
