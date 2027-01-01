import { Suspense } from "react";

import LoadingState from "@/components/common/LoadingState";
import OrganizationReview from "@/components/platform/OrganizationReview";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function OrganizationReviewPage({ params }: PageProps) {
  return (
    <Suspense fallback={<LoadingState message="Loading organization..." />}>
      <OrganizationReviewRoute params={params} />
    </Suspense>
  );
}

async function OrganizationReviewRoute({ params }: PageProps) {
  const { id } = await params;
  return <OrganizationReview id={id} />;
}
