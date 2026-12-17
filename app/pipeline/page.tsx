import { Suspense } from "react";
import { PipelineCardSkeleton, PipelineView } from "@/components/PipelineView";

export const metadata = { title: "CRM pipeline · Real estate CRM demo" };

export default function Page() {
  return (
    <Suspense fallback={<PipelineCardSkeleton />}>
      <PipelineView />
    </Suspense>
  );
}
