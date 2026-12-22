"use client";

import { ComingSoonCard } from "./ComingSoonCard";

interface GenericSegmentViewProps {
  segmentKey: string;
  title: string;
  path: string;
}

export function GenericSegmentView({ title }: GenericSegmentViewProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
        <h1 className="font-serif text-2xl font-bold text-[#702832]">
          {title}
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
          Manage and coordinate {title} for your organization.
        </p>
      </div>
      <ComingSoonCard />
    </div>
  );
}
