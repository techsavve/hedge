import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

/** The token is in the URL: never leak it to other sites through the Referer header. */
export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

export default async function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ResetPasswordForm token={token} />;
}
