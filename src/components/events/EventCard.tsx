import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import type { Event } from "@/lib/types";
import { formatDate, formatTimeRange } from "@/lib/format";
import OrganizerBadge from "./OrganizerBadge";
import StatusBadge from "./StatusBadge";

const FALLBACK_PHOTOS = [
  "/images/event-community.jpg",
  "/images/event-workshop.jpg",
  "/images/event-concert.jpg",
];

function getFallbackPhoto(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_PHOTOS[hash % FALLBACK_PHOTOS.length];
}

export function getEventCover(event: Event, photoIndex?: number): string {
  return (
    event.imageUrl ||
    event.image ||
    (typeof photoIndex === "number"
      ? FALLBACK_PHOTOS[photoIndex % FALLBACK_PHOTOS.length]
      : getFallbackPhoto(event.id))
  );
}

type Props = {
  event: Event;
  photoIndex?: number;
};

export default function EventCard({ event, photoIndex }: Props) {
  const coverSrc = getEventCover(event, photoIndex);
  const isLocalImage = coverSrc.startsWith("/");

  return (
    <Link
      href={`/events/${event.id}`}
      className="group block h-full rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <article className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-sm transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-rose-border group-hover:shadow-lg">
        <div className="relative h-56 w-full overflow-hidden bg-gradient-to-br from-primary via-secondary to-gold">
          <Image
            src={coverSrc}
            alt={event.title}
            fill
            unoptimized={!isLocalImage}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#230910]/70 via-[#230910]/15 to-transparent" />
          {event.status !== "PUBLISHED" && (
            <div className="absolute right-3 top-3">
              <StatusBadge status={event.status} />
            </div>
          )}
          {event.category && (
            <span className="absolute bottom-3 left-4 rounded-md border border-gold-light/40 bg-[#18060C]/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-light backdrop-blur-sm">
              {event.category}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-6 pb-5">
          <h3 className="font-display text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
            {event.title}
          </h3>
          <OrganizerBadge event={event} className="mt-2" />

          <ul className="mt-4 mb-6 space-y-2.5 text-sm text-muted">
            <li className="flex items-center gap-2">
              <CalendarDays aria-label="Date" className="h-4 w-4 shrink-0 text-primary" />
              <span>{formatDate(event.startsAt)}</span>
            </li>
            <li className="flex items-center gap-2">
              <Clock aria-label="Time" className="h-4 w-4 shrink-0 text-primary" />
              <span>{formatTimeRange(event.startsAt, event.endsAt)}</span>
            </li>
            <li className="flex items-center gap-2">
              <MapPin aria-label="Location" className="h-4 w-4 shrink-0 text-primary" />
              <span className="line-clamp-1">
                {event.city ? `${event.venue} · ${event.city}` : event.venue}
              </span>
            </li>
          </ul>

          <div className="mt-auto pt-2">
            <span className="block w-full rounded-lg border border-primary/40 px-4 py-2.5 text-center text-sm font-semibold text-primary transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-white">
              View Details
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
