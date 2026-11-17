import { api } from "@/lib/api/client";
import type { Category } from "@/types/finance";

export interface CategoryPayload {
  name: string;
  type: Category["type"];
  icon: string;
  color: string;
}

/**
 * No argument = all categories (transactions page).
 * "expense" / "income" = only that type (budgets page, settings page).
 */
export async function getCategories(type?: Category["type"]): Promise<Category[]> {
  const { data } = await api.get<Category[]>("/categories", {
    params: type ? { type } : undefined,
  });
  return data;
}

export async function getCategoryById(id: string): Promise<Category> {
  const { data } = await api.get<Category>(`/categories/${id}`);
  return data;
}

export async function createCategory(payload: CategoryPayload): Promise<Category> {
  const { data } = await api.post<Category>("/categories", payload);
  return data;
}

export async function updateCategory(
  id: string,
  payload: CategoryPayload
): Promise<Category> {
  const { data } = await api.patch<Category>(`/categories/${id}`, payload);
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  await api.delete(`/categories/${id}`);
}