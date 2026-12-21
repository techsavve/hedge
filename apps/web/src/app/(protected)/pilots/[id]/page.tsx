import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PilotDashboard } from "@/components/home/overview";
import { getSessionUser } from "@/lib/server-session";

export const metadata: Metadata = { title: "Pilot" };

export default async function PilotPage({ params }: { params: Promise<{ id: string }> }) {
  if ((await getSessionUser())?.role !== "admin") redirect("/dashboard");
  const { id } = await params;
  return <PilotDashboard id={id} />;
}
