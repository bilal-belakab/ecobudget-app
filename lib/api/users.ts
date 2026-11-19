import { api } from "@/lib/api/client";

export interface User {
  id: string;
  full_name: string;
  email: string;
  currency: string;
  alert_sensitivity: string;
  default_alert_threshold: number;
  initial_balance: string;
  created_at: string;
  updated_at: string;
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await api.get<User>("/users/me");
  return data;
}

/** Currency is always DZD in this app, so only name and email are updated. */
export async function updateCurrentUser(payload: {
  full_name: string;
  email: string;
}): Promise<User> {
  const { data } = await api.patch<User>("/users/me", payload);
  return data;
}

/** Permanently deletes the account and all of its data. */
export async function deleteCurrentUser(): Promise<void> {
  await api.delete("/users/me");
}