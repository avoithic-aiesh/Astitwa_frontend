"use client";

import { AdminTaskTrackingSection } from "@/components/dashboard/admin/AdminTaskTrackingSection";

export function TaskManagementSegment() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#702832]">
            Task Management &amp; Workload
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
            Track pending &amp; completed tasks, preparation timelines, checklists, milestones, and team member status.
          </p>
        </div>
      </div>

      <AdminTaskTrackingSection showWorkspaceLink={false} />
    </div>
  );
}
