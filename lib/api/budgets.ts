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

export async function updateBudget(
  id: string,
  payload: UpdateBudgetPayload
): Promise<BudgetBase> {
  const { data } = await api.patch<BudgetBase>(`/budgets/${id}`, payload);
  return data;
}

export async function deleteBudget(id: string): Promise<void> {
  await api.delete(`/budgets/${id}`);
}