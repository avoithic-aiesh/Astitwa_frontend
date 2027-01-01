import { BadgeCheck } from "lucide-react";

import type { Event } from "@/lib/types";

type Props = {
  event: Pick<Event, "organizationName" | "organizationVerified">;
  className?: string;
};

/** "By <organization>" with a verified mark when the platform has verified the organizer. */
export default function OrganizerBadge({ event, className = "" }: Props) {
  if (!event.organizationName) return null;

  return (
    <p className={`flex flex-wrap items-center gap-1.5 text-sm text-muted ${className}`}>
      <span>
        By <span className="font-semibold text-foreground">{event.organizationName}</span>
      </span>
      {event.organizationVerified && (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
          <BadgeCheck size={14} aria-hidden="true" />
          Verified organizer
        </span>
      )}
    </p>
  );
}
