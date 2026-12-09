import axios from "axios";

import { clearSession, getToken } from "@/lib/auth";
import { getDictionary, isLocale } from "@/lib/i18n";
import { DEFAULT_LOCALE } from "@/lib/i18n/types";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// Attach the JWT and active UI language to every request
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;

  if (typeof document !== "undefined" && isLocale(document.documentElement.lang)) {
    config.headers["Accept-Language"] = document.documentElement.lang;
  }
  return config;
});

// Token missing / expired -> clear the session and go back to the login page
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const path = window.location.pathname;
      const onAuthPage = path.startsWith("/login") || path.startsWith("/signup");
      if (!onAuthPage) {
        clearSession();
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(err: unknown, fallback?: string): string {
  const locale =
    typeof document !== "undefined" && isLocale(document.documentElement.lang)
      ? document.documentElement.lang
      : DEFAULT_LOCALE;
  const dict = getDictionary(locale);
  const defaultFallback = fallback ?? dict.common.genericError;

  if (axios.isAxiosError(err)) {
    if (err.code === "ERR_NETWORK") {
      return dict.common.networkError;
    }
    const data = err.response?.data as
      | { message?: string; error?: string }
      | undefined;
    return data?.message ?? data?.error ?? defaultFallback;
  }
  return defaultFallback;
}