"use client";

import { ComingSoonCard } from "./ComingSoonCard";

export function TaskManagementSegment() {
  return (
    <div className="space-y-6">
      {/* Segment Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#702832]">
            Task Management & Workload
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
            Track assignments, milestone delivery schedules, and member ownership for cultural events.
          </p>
        </div>
      </div>

      <ComingSoonCard />
    </div>
  );
}
