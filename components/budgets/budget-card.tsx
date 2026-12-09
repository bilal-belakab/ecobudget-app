"use client";

import { BellOff, ExternalLink, Loader2, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";

import { AnimatedProgressBar, EASE_OUT } from "@/components/motion/primitives";
import { CategoryIcon } from "@/components/transactions/category-icon";
import { useLanguage } from "@/context/language-context";
import { currentMonth, formatAmount } from "@/lib/format";
import type { Budget } from "@/types/finance";

export type BudgetStatus = "healthy" | "warning" | "exceeded";

const STYLES: Record<
  BudgetStatus,
  { tile: string; badge: string; bar: string; remaining: string; spent: string }
> = {
  healthy: {
    tile: "bg-secondary-container text-on-secondary-container",
    badge: "bg-secondary-container text-on-secondary-container font-semibold",
    bar: "bg-primary",
    remaining: "text-primary font-semibold",
    spent: "font-semibold text-on-surface",
  },
  warning: {
    tile: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300",
    badge: "bg-amber-100 text-amber-800 font-bold dark:bg-amber-900/40 dark:text-amber-300",
    bar: "bg-amber-500",
    remaining: "text-amber-700 font-bold dark:text-amber-400",
    spent: "font-semibold text-on-surface",
  },
  exceeded: {
    tile: "bg-error-container text-on-error-container",
    badge: "bg-error-container text-on-error-container font-bold",
    bar: "bg-error",
    remaining: "text-error font-bold",
    spent: "font-bold text-error",
  },
};

type BudgetCardProps = {
  budget: Budget;
  status: BudgetStatus;
  onEdit: (b: Budget) => void;
  onDelete: (b: Budget) => void;
  editing: boolean;
  month: string;
};

export function BudgetCard({ budget, status, onEdit, onDelete, editing, month }: BudgetCardProps) {
  const { dict, t, categoryLabel } = useLanguage();
  const pct = Math.round(budget.percentage);
  const width = Math.max(0, Math.min(100, budget.percentage));
  const isFull = budget.remaining <= 0 || budget.percentage >= 100;
  const isPastMonth = month < currentMonth();
  const isFutureMonth = month > currentMonth();
  const s = STYLES[isFull ? "exceeded" : status];

  const catName = categoryLabel(budget.category.name, budget.category.is_default);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
      className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-space-md shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex flex-col justify-between gap-space-md lg:flex-row lg:items-center">
        {/* Category */}
        <div className="flex min-w-0 sm:min-w-[240px] items-center gap-space-md">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${s.tile}`}
          >
            <CategoryIcon name={budget.category.icon} className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-space-xs">
              <h3 className="truncate font-headline-sm text-headline-sm font-bold text-on-surface">
                {catName}
              </h3>
              <span
                className={`whitespace-nowrap rounded-full px-2.5 py-0.5 font-label-sm text-label-sm ${s.badge}`}
              >
                {status === "exceeded"
                  ? t(dict.budgets.exceededBadge, { pct })
                  : `${pct}%`}
              </span>
              {!budget.alert_enabled && (
                <span title={dict.budgets.alertsOffTitle} className="text-outline">
                  <BellOff className="h-4 w-4" />
                </span>
              )}
            </div>
            <span className="mt-0.5 block font-body-sm text-body-sm text-outline">
              {t(dict.budgets.monthlyLimit, {
                amount: formatAmount(budget.monthly_limit),
                currency: dict.common.currency,
              })}
            </span>
          </div>
        </div>

        {/* Progress */}
        <div className="max-w-xl flex-1">
          <div className="mb-1 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-space-sm">
            <span className={`font-body-sm text-body-sm ${s.spent}`}>
              {formatAmount(budget.spent)} {dict.common.currency}{" "}
              <span className="font-normal text-outline">
                / {formatAmount(budget.monthly_limit)} {dict.common.currency}
              </span>
            </span>
            <span className={`font-label-sm text-label-sm ${s.remaining}`}>
              {budget.remaining < 0
                ? t(dict.budgets.overBy, {
                    amount: formatAmount(budget.remaining),
                    currency: dict.common.currency,
                  })
                : t(dict.budgets.remainingAmount, {
                    amount: formatAmount(budget.remaining),
                    currency: dict.common.currency,
                  })}
            </span>
          </div>
          <AnimatedProgressBar
            percentage={width}
            className="h-3 w-full overflow-hidden rounded-full bg-surface-container"
            barClassName={`h-full rounded-full ${s.bar}`}
          />
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center justify-end gap-space-xs">
          {!isFutureMonth && (
            <Link
              href={`/transactions?category=${budget.category.id}&month=${month}`}
              title={dict.budgets.viewTransactionsTitle}
              className="flex h-8 items-center gap-1.5 rounded-lg px-space-sm font-label-sm text-label-sm text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
            >
              <span className="hidden sm:inline">{dict.budgets.viewTransactions}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}

          {!isPastMonth && (
            <>
              <button
                type="button"
                title={dict.common.edit}
                aria-label={dict.common.edit}
                onClick={() => onEdit(budget)}
                disabled={editing}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
              >
                {editing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
              </button>
              <button
                type="button"
                title={dict.common.delete}
                aria-label={dict.common.delete}
                onClick={() => onDelete(budget)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-error-container/30 hover:text-error"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
