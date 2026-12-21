import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { SessionHydrator } from "@/datasource/auth";
import { getSessionUser } from "@/lib/server-session";

/** Every page below needs a signed-in, active user; the API is the judge. */
export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return (
    <SessionHydrator user={user}>
      <AppShell>{children}</AppShell>
    </SessionHydrator>
  );
}
