import { api } from "@/lib/api/client";
import type {
  Budget,
  BudgetBase,
  CreateBudgetPayload,
  UpdateBudgetPayload,
} from "@/types/finance";

/** month = "YYYY-MM" */
export async function getBudgets(month: string): Promise<Budget[]> {
  const { data } = await api.get<Budget[]>("/budgets", { params: { month } });
  return data;
}

export async function getBudgetById(id: string): Promise<BudgetBase> {
  const { data } = await api.get<BudgetBase>(`/budgets/${id}`);
  return data;
}

export async function createBudget(payload: CreateBudgetPayload): Promise<BudgetBase> {
  const { data } = await api.post<BudgetBase>("/budgets", payload);
  return data;
}

// You wrote "api/budget/{id}" for the update route; I assumed it is "/budgets/{id}" (plural),
// like the other budget routes. Change it here if your backend really uses "/budget/{id}".
export async function updateBudget(
  id: string,
  payload: UpdateBudgetPayload
): Promise<BudgetBase> {
  const { data } = await api.put<BudgetBase>(`/budgets/${id}`, payload);
  return data;
}

export async function deleteBudget(id: string): Promise<void> {
  await api.delete(`/budgets/${id}`);
}