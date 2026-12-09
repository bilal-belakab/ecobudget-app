import { getDictionary, localizeCategoryName } from "@/lib/i18n";
import { DEFAULT_LOCALE, LOCALE_META, type Locale } from "@/lib/i18n/types";
import type { Category } from "@/types/finance";

const FALLBACK_CATEGORY = {
  name: "Uncategorized",
  color: "#6d7a77",
  icon: "Tag",
} as const;

/** Safe display metadata when a transaction's category is null (e.g. legacy or deleted category). */
export function resolveCategoryMeta(
  category:
    | (Pick<Category, "name" | "color" | "icon"> & { is_default?: boolean })
    | null
    | undefined,
  locale: Locale = DEFAULT_LOCALE
): { name: string; color: string; icon: string } {
  const dict = getDictionary(locale);
  const name = category?.name
    ? localizeCategoryName(category.name, dict, category.is_default)
    : dict.common.uncategorized || FALLBACK_CATEGORY.name;
  return {
    name,
    color: category?.color || FALLBACK_CATEGORY.color,
    icon: category?.icon || FALLBACK_CATEGORY.icon,
  };
}

/** 4200 -> "4 200", 1234.5 -> "1 234.50" (sign is NOT included; BiDi-isolated for RTL) */
export function formatAmount(value: number | string): string {
  const n = Math.abs(Number(value));
  const hasDecimals = Math.round(n * 100) % 100 !== 0;
  const [int, dec] = n.toFixed(hasDecimals ? 2 : 0).split(".");
  const spaced = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const formatted = dec ? `${spaced}.${dec}` : spaced;
  return `\u2066${formatted}\u2069`;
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

export function monthLabel(month: string, locale: Locale = DEFAULT_LOCALE): string {
  const [y, m] = month.split("-").map(Number);
  const intl = LOCALE_META[locale]?.intl ?? LOCALE_META[DEFAULT_LOCALE].intl;
  return new Date(y, m - 1, 1).toLocaleDateString(intl, {
    month: "long",
    year: "numeric",
  });
}

export function shortMonthLabel(
  monthNumber: number,
  locale: Locale = DEFAULT_LOCALE
): string {
  const intl = LOCALE_META[locale]?.intl ?? LOCALE_META[DEFAULT_LOCALE].intl;
  return new Date(2026, monthNumber - 1, 1).toLocaleDateString(intl, {
    month: "short",
  });
}

export function fullMonthName(
  monthNumber: number,
  locale: Locale = DEFAULT_LOCALE
): string {
  const intl = LOCALE_META[locale]?.intl ?? LOCALE_META[DEFAULT_LOCALE].intl;
  return new Date(2026, monthNumber - 1, 1).toLocaleDateString(intl, {
    month: "long",
  });
}

export function formatDateTime(
  iso: string,
  locale: Locale = DEFAULT_LOCALE
): {
  day: string;
  time: string | null;
  highlight: boolean;
} {
  const d = new Date(iso);
  const now = new Date();
  const intl = LOCALE_META[locale]?.intl ?? LOCALE_META[DEFAULT_LOCALE].intl;
  const dict = getDictionary(locale);

  const startOfDay = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  const time = d.toLocaleTimeString(intl, {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (diffDays === 0) return { day: dict.common.today, time, highlight: true };
  if (diffDays === 1)
    return { day: dict.common.yesterday, time, highlight: true };
  return {
    day: d.toLocaleDateString(intl, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    time: null,
    highlight: false,
  };
}

/** "17 Nov 2026" (localized) */
export function formatShortDate(
  iso: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  const intl = LOCALE_META[locale]?.intl ?? LOCALE_META[DEFAULT_LOCALE].intl;
  return new Date(iso).toLocaleDateString(intl, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
