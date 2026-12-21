import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { EvaluationLog } from "@/components/sop/dashboard/widgets/compliance/evaluations";

export const metadata: Metadata = { title: "Evaluations" };

export default function EvaluationsPage() {
  return (
    <>
      <PageHeader title="Evaluations" meta="Daily SOP compliance and execution log" />
      <EvaluationLog />
    </>
  );
}
