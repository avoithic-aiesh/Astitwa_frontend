export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date));
}

export function formatDateTime(date: string): string {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

export function isUpcoming(startsAt: string): boolean {
  return new Date(startsAt).getTime() > Date.now();
}

export function isPast(endsAt: string): boolean {
  return new Date(endsAt).getTime() < Date.now();
}

export function formatTimeRange(startsAt: string, endsAt: string): string {
  const fmt = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" });
  return `${fmt.format(new Date(startsAt))} – ${fmt.format(new Date(endsAt))}`;
}

export function formatLongDate(date: string): string {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
}

export function formatCurrencyNPR(amount: number, currency: string = "NPR"): string {
  return new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: currency,
  }).format(amount);
}
