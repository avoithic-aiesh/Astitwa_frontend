"use client";

import Link from "next/link";
import { PagodaIcon } from "@/components/common/PagodaLogo";
import { ChevronRightIcon } from "@/components/dashboard/icons/AdminIcons";

export function ContentCalendarPreview() {
  return (
    <div className="flex flex-col rounded-2xl border border-[#E8E1D7] bg-[#FFFFFF] p-7 shadow-xs">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E8E1D7] pb-5">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#702832]">
            Content Calendar Preview
          </h2>
          <p className="mt-0.5 text-xs text-[#78716C]">
            Scheduled posts queue across Instagram & Facebook channels.
          </p>
        </div>

        <Link
          href="/admin/content-calendar"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#702832] transition-colors hover:text-[#B69252]"
        >
          View Calendar <ChevronRightIcon size={14} />
        </Link>
      </div>

      {/* Coming Soon */}
      <div className="mt-6 flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/40 px-6 py-10 text-center">
        <PagodaIcon variant="light" size={44} />
        <p className="mt-3 font-serif text-lg font-bold text-[#702832]">
          Coming Soon
        </p>
      </div>
    </div>
  );
}
