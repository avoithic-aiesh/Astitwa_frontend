import { Suspense } from "react";
import PlanClient from "./PlanClient";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function Page({ params }: PageProps) {
  return (
    <Suspense fallback={<p>Loading event...</p>}>
      <PlanRoute params={params} />
    </Suspense>
  );
}

async function PlanRoute({ params }: PageProps) {
  const { id } = await params;
  return <PlanClient id={id} />;
}