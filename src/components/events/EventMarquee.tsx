import type { Event } from "@/lib/types";
import EventCard from "./EventCard";

type Props = {
  events: Event[];
};

// Seconds each card takes to travel past, so the motion stays slow and calm.
const SECONDS_PER_CARD = 7;
// Each half of the track holds at least this many cards so it always fills the row.
const MIN_CARDS_PER_HALF = 6;

export default function EventMarquee({ events }: Props) {
  if (events.length === 0) return null;

  const repeats = Math.ceil(MIN_CARDS_PER_HALF / events.length);
  const half = Array.from({ length: repeats }, () => events).flat();
  const duration = half.length * SECONDS_PER_CARD;

  return (
    <div
      className="event-marquee -mx-1 overflow-hidden px-1 py-3"
      aria-roledescription="carousel"
      aria-label="Upcoming events"
    >
      <div
        className="event-marquee-track flex w-max"
        style={{ animationDuration: `${duration}s` }}
      >
        {[0, 1].map((copy) =>
          half.map((event, index) => (
            <div
              key={`${copy}-${index}-${event.id}`}
              className="mr-6 w-80 shrink-0"
              // The second copy only exists to make the loop seamless.
              aria-hidden={copy === 1 ? true : undefined}
              inert={copy === 1 ? true : undefined}
            >
              <EventCard event={event} photoIndex={index} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
