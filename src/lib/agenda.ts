import type { AgendaItem } from "./types";

export async function getAgendaItems(eventId: string): Promise<AgendaItem[]> {
  const res = await fetch(`/api/events/${eventId}/agenda`);
  if (!res.ok) throw new Error("Failed to fetch agenda");
  const data = await res.json();
  return data.agendaItems;
}

export async function createAgendaItem(eventId: string, data: {
  title: string;
  description?: string;
  itemType: "SESSION" | "ACTIVITY" | "BREAK";
  speakerName?: string | null;
  location?: string | null;
  startsAt: string;
  endsAt: string;
  position: number;
}): Promise<AgendaItem> {
  const res = await fetch(`/api/events/${eventId}/agenda`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to create agenda item");
  }
  return res.json();
}

export async function updateAgendaItem(eventId: string, itemId: string, data: Partial<{
  title: string;
  description?: string;
  itemType?: "SESSION" | "ACTIVITY" | "BREAK";
  speakerName?: string | null;
  location?: string | null;
  startsAt: string;
  endsAt: string;
  position: number;
}>): Promise<AgendaItem> {
  const res = await fetch(`/api/events/${eventId}/agenda/${itemId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to update agenda item");
  }
  return res.json();
}

export async function deleteAgendaItem(eventId: string, itemId: string): Promise<void> {
  const res = await fetch(`/api/events/${eventId}/agenda/${itemId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to delete agenda item");
  }
}