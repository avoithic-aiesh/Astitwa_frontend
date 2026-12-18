import { apiRequest } from "./api";
import type { Budget, BudgetSummary, Expense, ExpenseInput } from "./types";

export async function getBudget(
  eventId: string
): Promise<{ budget: Budget; expenses: Expense[]; summary: BudgetSummary }> {
  return apiRequest<{
    budget: Budget;
    expenses: Expense[];
    summary: BudgetSummary;
  }>(`/events/${encodeURIComponent(eventId)}/budget`);
}

export async function setBudget(
  eventId: string,
  input: { totalBudget: number; currency?: string }
): Promise<{ budget: Budget; summary: BudgetSummary }> {
  return apiRequest<{ budget: Budget; summary: BudgetSummary }>(
    `/events/${encodeURIComponent(eventId)}/budget`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    }
  );
}

export async function createExpense(
  eventId: string,
  input: ExpenseInput
): Promise<Expense> {
  const res = await apiRequest<{ expense: Expense }>(
    `/events/${encodeURIComponent(eventId)}/expenses`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return res.expense;
}

export async function updateExpense(
  eventId: string,
  expenseId: string,
  input: Partial<ExpenseInput>
): Promise<Expense> {
  const res = await apiRequest<{ expense: Expense }>(
    `/events/${encodeURIComponent(eventId)}/expenses/${encodeURIComponent(expenseId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );
  return res.expense;
}

export async function voidExpense(
  eventId: string,
  expenseId: string
): Promise<Expense> {
  return updateExpense(eventId, expenseId, { status: "VOID" });
}
