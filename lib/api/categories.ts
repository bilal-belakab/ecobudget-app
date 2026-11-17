import { api } from "@/lib/api/client";
import type { Category } from "@/types/finance";

export async function getCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>("/categories");
  return data;
}