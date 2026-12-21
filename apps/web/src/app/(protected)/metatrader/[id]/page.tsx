import type { Metadata } from "next";
import { MtAccountDetail } from "@/components/trading/dashboard/widgets/metatrader/accounts/widget/account[id]";

export const metadata: Metadata = { title: "MetaTrader account" };

export default async function MetaTraderAccountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MtAccountDetail id={id} />;
}
