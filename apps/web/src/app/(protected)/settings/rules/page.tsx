import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/card";
import { RulesManager } from "@/components/sop/dashboard/widgets/compliance/rules";
import { getSessionUser } from "@/lib/server-session";

export const metadata: Metadata = { title: "SOP checklist" };

export default async function RulesPage() {
  if ((await getSessionUser())?.role !== "admin") redirect("/dashboard");
  return (
    <>
      <PageHeader title="SOP checklist" meta="Each active rule is an equal share of a session’s score" />
      <RulesManager />
    </>
  );
}
