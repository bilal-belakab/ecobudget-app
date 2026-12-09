"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { getBudgets } from "@/lib/api/budgets";
import { currentMonth, formatAmount } from "@/lib/format";
import {
  formatMessage,
  getDictionary,
  localizeCategoryName,
} from "@/lib/i18n";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/types";
import type { Budget } from "@/types/finance";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type AlertLevel = "warning" | "exceeded";

export interface BudgetNotification {
  /** Unique key: `budget-{budgetId}-{month}-{level}` */
  id: string;
  budgetId: string;
  categoryId: string;
  categoryName: string;
  categoryIsDefault?: boolean;
  categoryIcon: string;
  categoryColor: string;
  month: string;
  limit: number;
  spent: number;
  percentage: number;
  level: AlertLevel;
  createdAt: string;
  read: boolean;
  dismissed: boolean;
}

interface NotificationContextValue {
  notifications: BudgetNotification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  dismiss: (id: string) => void;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

// ---------------------------------------------------------------------------
// localStorage helpers
// ---------------------------------------------------------------------------

const READ_KEY = "ecobudget_read_alerts";
const DISMISSED_KEY = "ecobudget_dismissed_alerts";

function loadSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function saveSet(key: string, s: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...s]));
  } catch {
    /* quota / SSR – ignore */
  }
}

// ---------------------------------------------------------------------------
// Threshold config
// ---------------------------------------------------------------------------

const WARNING_PCT = 80; // >=80% → warning
const EXCEEDED_PCT = 100; // >=100% → exceeded

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<BudgetNotification[]>([]);
  const prevIdsRef = useRef<Set<string>>(new Set());

  // ---- Core: fetch budgets for the current month & compute alerts ---------
  const refreshNotifications = useCallback(async () => {
    try {
      const month = currentMonth();
      const budgets: Budget[] = await getBudgets(month);

      const readSet = loadSet(READ_KEY);
      const dismissedSet = loadSet(DISMISSED_KEY);

      const next: BudgetNotification[] = [];

      for (const b of budgets) {
        if (!b.alert_enabled) continue;

        const limit = Number(b.monthly_limit);
        if (limit <= 0) continue;

        const pct = Math.round((b.spent / limit) * 100);

        const levels: AlertLevel[] = [];
        if (pct >= EXCEEDED_PCT) levels.push("exceeded");
        if (pct >= WARNING_PCT) levels.push("warning");

        for (const level of levels) {
          const id = `budget-${b.id}-${month}-${level}`;
          if (dismissedSet.has(id)) continue;

          next.push({
            id,
            budgetId: b.id,
            categoryId: b.category.id,
            categoryName: b.category.name,
            categoryIsDefault: b.category.is_default,
            categoryIcon: b.category.icon,
            categoryColor: b.category.color,
            month,
            limit,
            spent: b.spent,
            percentage: pct,
            level,
            createdAt: new Date().toISOString(),
            read: readSet.has(id),
            dismissed: false,
          });
        }
      }

      // De-duplicate: keep only the highest severity per budget
      const perBudget = new Map<string, BudgetNotification>();
      for (const n of next) {
        const existing = perBudget.get(n.budgetId);
        if (!existing || n.level === "exceeded") {
          perBudget.set(n.budgetId, n);
        }
      }

      const result = [...perBudget.values()];

      // Detect newly-appeared notification IDs for toast
      const newIds = new Set(result.map((n) => n.id));
      const previousIds = prevIdsRef.current;
      for (const n of result) {
        if (!previousIds.has(n.id) && previousIds.size > 0) {
          // Fire a custom event so the toast component can pick it up
          window.dispatchEvent(
            new CustomEvent("ecobudget:budget-alert", { detail: n })
          );
        }
      }
      prevIdsRef.current = newIds;

      setNotifications(result);
    } catch {
      /* API down – keep existing state */
    }
  }, []);

  // ---- Mark-as-read / dismiss helpers ------------------------------------
  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    const s = loadSet(READ_KEY);
    s.add(id);
    saveSet(READ_KEY, s);
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    const s = loadSet(READ_KEY);
    for (const n of notifications) s.add(n.id);
    saveSet(READ_KEY, s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifications]);

  const dismiss = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    const s = loadSet(DISMISSED_KEY);
    s.add(id);
    saveSet(DISMISSED_KEY, s);
  }, []);

  // ---- Fetch on mount + listen for data-change events --------------------
  useEffect(() => {
    refreshNotifications();

    const handler = () => {
      // Small delay so the API reflects the write
      setTimeout(() => refreshNotifications(), 600);
    };

    window.addEventListener("ecobudget:data-changed", handler);
    return () => window.removeEventListener("ecobudget:data-changed", handler);
  }, [refreshNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        dismiss,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used inside NotificationProvider");
  return ctx;
}

// ---------------------------------------------------------------------------
// Helper: human-readable alert text
// ---------------------------------------------------------------------------

export function alertMessage(
  n: BudgetNotification,
  locale: Locale = DEFAULT_LOCALE
): string {
  const dict = getDictionary(locale);
  const spent = formatAmount(n.spent);
  const limit = formatAmount(n.limit);
  const category = localizeCategoryName(
    n.categoryName,
    dict,
    n.categoryIsDefault
  );
  if (n.level === "exceeded") {
    return formatMessage(dict.notifications.overBudgetMessage, {
      category,
      spent,
      limit,
      currency: dict.common.currency,
      pct: n.percentage,
    });
  }
  return formatMessage(dict.notifications.reachedBudgetMessage, {
    category,
    spent,
    limit,
    currency: dict.common.currency,
    pct: n.percentage,
  });
}
