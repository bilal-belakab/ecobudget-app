import type { Category } from "@/types/finance";

const FALLBACK_CATEGORY = {
  name: "Uncategorized",
  color: "#6d7a77",
  icon: "Tag",
} as const;

/** Safe display metadata when a transaction's category is null (e.g. legacy or deleted category). */
export function resolveCategoryMeta(
  category: Pick<Category, "name" | "color" | "icon"> | null | undefined
): { name: string; color: string; icon: string } {
  return {
    name: category?.name || FALLBACK_CATEGORY.name,
    color: category?.color || FALLBACK_CATEGORY.color,
    icon: category?.icon || FALLBACK_CATEGORY.icon,
  };
}

/** 4200 -> "4 200", 1234.5 -> "1 234.50" (sign is NOT included) */
export function formatAmount(value: number | string): string {
  const n = Math.abs(Number(value));
  const hasDecimals = Math.round(n * 100) % 100 !== 0;
  const [int, dec] = n.toFixed(hasDecimals ? 2 : 0).split(".");
  const spaced = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return dec ? `${spaced}.${dec}` : spaced;
}

/** "YYYY-MM" for today */
export function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): {
  day: string;
  time: string | null;
  highlight: boolean;
} {
  const d = new Date(iso);
  const now = new Date();
  const startOfDay = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  const time = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (diffDays === 0) return { day: "Today", time, highlight: true };
  if (diffDays === 1) return { day: "Yesterday", time, highlight: true };
  return {
    day: d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    time: null,
    highlight: false,
  };
}

/** "17 Nov 2026" */
export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}