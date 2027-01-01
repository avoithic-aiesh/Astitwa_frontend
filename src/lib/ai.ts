import type { EventDraft, EventDraftInput } from "./types";
import { apiRequest } from "./api";

// Asks the backend for a suggested event draft. Nothing is saved.
// Errors keep the server's message (and HTTP status) for display.
export async function getEventDraft(
  input: EventDraftInput,
  signal?: AbortSignal
): Promise<EventDraft> {
  const res = await apiRequest<{ draft: EventDraft }>("/ai/event-draft", {
    method: "POST",
    body: JSON.stringify(input),
    signal,
  });
  return res.draft;
}
