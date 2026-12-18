import { apiRequest } from "./api";
import type { AgendaInput, AgendaItem } from "./types";

export async function getAgenda(eventId: string): Promise<AgendaItem[]> {
  const res = await apiRequest<{ agendaItems: AgendaItem[] }>(
    `/events/${encodeURIComponent(eventId)}/agenda`
  );
  return res.agendaItems ?? [];
}

export async function createAgendaItem(
  eventId: string,
  input: AgendaInput
): Promise<AgendaItem> {
  const res = await apiRequest<{ agendaItem: AgendaItem }>(
    `/events/${encodeURIComponent(eventId)}/agenda`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return res.agendaItem;
}

export async function updateAgendaItem(
  eventId: string,
  itemId: string,
  input: Partial<AgendaInput>
): Promise<AgendaItem> {
  const res = await apiRequest<{ agendaItem: AgendaItem }>(
    `/events/${encodeURIComponent(eventId)}/agenda/${encodeURIComponent(itemId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );
  return res.agendaItem;
}

export async function deleteAgendaItem(
  eventId: string,
  itemId: string
): Promise<void> {
  await apiRequest(
    `/events/${encodeURIComponent(eventId)}/agenda/${encodeURIComponent(itemId)}`,
    {
      method: "DELETE",
    }
  );
}
