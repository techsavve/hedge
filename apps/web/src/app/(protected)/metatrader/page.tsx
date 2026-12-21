import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { MtAccountsGrid } from "@/components/trading/dashboard/widgets/metatrader/accounts";

export const metadata: Metadata = { title: "MetaTrader" };

export default function MetaTraderPage() {
  return (
    <>
      <PageHeader title="MetaTrader accounts" />
      <MtAccountsGrid />
    </>
  );
}
