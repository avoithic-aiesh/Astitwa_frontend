
import type { Event, EventStatus } from "./types";
import { apiRequest } from "./api";

export type CreateEventData = {
  title: string;
  description?: string;
  venue: string;
  /** Optional. An empty string clears the value on the backend. */
  address?: string | null;
  city?: string | null;
  startsAt: string;
  endsAt: string;
  capacity: number;
  /** New events default to DRAFT in the backend. */
  status?: EventStatus;
  /** Event poster / cover image URL. */
  imageUrl?: string;
  category?: string | null;
  tags?: string[];
};

export type UpdateEventData = Partial<CreateEventData> & {
  status?: Event["status"];
};

export type AdminRegistration = {
  id: string;
  registeredAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
};

export async function getAdminEvents(): Promise<Event[]> {
  const body = await apiRequest<{ events: Event[] }>("/events/admin/all");
  return body.events ?? [];
}

export async function createEvent(data: CreateEventData): Promise<Event> {
  const body = await apiRequest<{ event: Event }>("/events", {
    method: "POST",
    body: JSON.stringify(data),
  });

  return body.event;
}

export async function updateEvent(
  id: string,
  changes: UpdateEventData
): Promise<Event> {
  const body = await apiRequest<{ event: Event }>(
    `/events/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(changes),
    }
  );

  return body.event;
}

export async function publishEvent(id: string): Promise<Event> {
  return updateEvent(id, { status: "PUBLISHED" });
}

export async function cancelEvent(id: string): Promise<Event> {
  return updateEvent(id, { status: "CANCELLED" });
}

export async function deleteEvent(id: string): Promise<void> {
  await apiRequest(`/events/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getEventRegistrations(
  eventId: string
): Promise<AdminRegistration[]> {
  const body = await apiRequest<{ registrations: AdminRegistration[] }>(
    `/events/${encodeURIComponent(eventId)}/registrations`
  );

  return body.registrations ?? [];
}
