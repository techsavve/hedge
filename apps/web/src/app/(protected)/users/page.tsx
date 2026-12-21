import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UsersManager } from "@/components/team/dashboard/widgets/admin/users";
import { getSessionUser } from "@/lib/server-session";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  if ((await getSessionUser())?.role !== "admin") redirect("/dashboard");
  return <UsersManager />;
}
