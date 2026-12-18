import { Suspense } from "react";
import LoadingState from "@/components/common/LoadingState";
import PlanClient from "./PlanClient";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function Page({ params }: PageProps) {
  return (
    <Suspense fallback={<LoadingState message="Loading event..." />}>
      <PlanRoute params={params} />
    </Suspense>
  );
}

async function PlanRoute({ params }: PageProps) {
  const { id } = await params;
  return <PlanClient id={id} />;
}