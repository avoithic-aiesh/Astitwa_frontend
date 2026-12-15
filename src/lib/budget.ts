import type { Budget, Expense, BudgetSummary } from "./types";

export async function getBudget(eventId: string): Promise<{ budget: Budget; expenses: Expense[]; summary: BudgetSummary }> {
  const res = await fetch(`/api/events/${eventId}/budget`);
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to fetch budget");
  }
  return res.json();
}

export async function updateBudget(eventId: string, data: { totalBudget: number; currency?: string }): Promise<{ budget: Budget; summary: BudgetSummary }> {
  const res = await fetch(`/api/events/${eventId}/budget`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to update budget");
  }
  return res.json();
}

export async function createExpense(eventId: string, data: {
  category: "VENUE" | "CATERING" | "MARKETING" | "EQUIPMENT" | "TRANSPORT" | "STAFF" | "PRINTING" | "OTHER";
  description: string;
  vendor?: string | null;
  amount: number;
  expenseDate?: string;
  status?: "PLANNED" | "PAID";
}): Promise<Expense> {
  const res = await fetch(`/api/events/${eventId}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to create expense");
  }
  return res.json();
}

export async function updateExpense(eventId: string, expenseId: string, data: Partial<{
  category: "VENUE" | "CATERING" | "MARKETING" | "EQUIPMENT" | "TRANSPORT" | "STAFF" | "PRINTING" | "OTHER";
  description: string;
  vendor?: string | null;
  amount: number;
  expenseDate?: string;
  status?: "PLANNED" | "PAID";
}>): Promise<Expense> {
  const res = await fetch(`/api/events/${eventId}/expenses/${expenseId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to update expense");
  }
  return res.json();
}

export async function deleteExpense(eventId: string, expenseId: string): Promise<void> {
  const res = await fetch(`/api/events/${eventId}/expenses/${expenseId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to delete expense");
  }
}