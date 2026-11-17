import { api } from "@/lib/api/client";
import type { AuthResponse } from "@/types/auth";

const LOGIN_PATH = "/auth/login";
// NOTE: you wrote "/api/auth/refister" - I assumed that is a typo for "register".
// If your backend really uses a different spelling, change it here.
const REGISTER_PATH = "/auth/register";

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>(LOGIN_PATH, { email, password });
  return data;
}

export async function register(payload: {
  full_name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>(REGISTER_PATH, {
    ...payload,
    currency: "DZD", // the app only uses DZD, so it's always sent and never shown in the UI
  });
  return data;
}