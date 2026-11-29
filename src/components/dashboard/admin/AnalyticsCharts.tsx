"use client";

import { PagodaIcon } from "@/components/common/PagodaLogo";

const placeholderCards = [
  "Social Media Performance",
  "Event Registrations & Attendance",
];

export function AnalyticsCharts() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {placeholderCards.map((title) => (
        <div
          key={title}
          className="flex min-h-[360px] flex-col rounded-2xl border border-[#E8E1D7] bg-[#FFFFFF] p-6 pb-6 shadow-xs"
        >
          <h3 className="font-serif text-lg font-bold text-[#702832]">{title}</h3>
          <div className="my-4 h-px w-full bg-[#E8E1D7]" />
          <div className="flex flex-1 flex-col items-center justify-center">
            <PagodaIcon variant="light" size={44} />
            <p className="mt-3 font-serif text-lg font-bold text-[#702832]">
              Coming Soon
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
