"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  CheckCircle2,
  History as HistoryIcon,
  Info,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { AnimatedProgressBar, EASE_OUT } from "@/components/motion/primitives";
import { CategoryIcon } from "@/components/transactions/category-icon";
import { useLanguage } from "@/context/language-context";
import { formatAmount, formatShortDate } from "@/lib/format";
import type { Goal } from "@/types/finance";

type MenuItem = { label: string; icon: LucideIcon; onClick: () => void; danger?: boolean };

function GoalMenu({ items, title }: { items: MenuItem[]; title: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        title={title}
        aria-label={title}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
      >
        <MoreVertical className="h-5 w-5" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.14, ease: EASE_OUT }}
            className="absolute end-0 top-full z-20 mt-1 w-44 origin-top-right rtl:origin-top-left rounded-lg border border-outline-variant/30 dark:border-white/10 bg-surface-container-lowest py-1 shadow-md"
          >
            {items.map(({ label, icon: Icon, onClick, danger }) => (
              <button
                key={label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onClick();
                }}
                className={`flex w-full items-center gap-space-xs px-space-sm py-1.5 text-start font-label-sm text-label-sm transition-colors ${
                  danger
                    ? "text-error hover:bg-error-container"
                    : "text-on-surface hover:bg-surface-container"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

type GoalCardProps = {
  goal: Goal;
  busy: boolean;
  onAdd: (g: Goal) => void;
  onWithdraw: (g: Goal) => void;
  onEdit: (g: Goal) => void;
  onHistory: (g: Goal) => void;
  onCancel: (g: Goal) => void;
  onAchieve: (g: Goal) => void;
  onReactivate: (g: Goal) => void;
  onDelete: (g: Goal) => void;
};

export function GoalCard({
  goal,
  busy,
  onAdd,
  onWithdraw,
  onEdit,
  onHistory,
  onCancel,
  onAchieve,
  onReactivate,
  onDelete,
}: GoalCardProps) {
  const { locale, dict, t } = useLanguage();
  const current = Number(goal.current_amount);
  const target = Number(goal.target_amount);
  const pctRaw = target > 0 ? (current / target) * 100 : 0;
  const pct = pctRaw >= 100 ? 100 : Math.floor(pctRaw);
  const remaining = Math.max(0, target - current);

  const { status } = goal;
  const canceled = status === "canceled";
  const achieved = status === "achieved";
  const completed = status === "completed";
  const reached = completed || achieved;

  const menu: MenuItem[] = [];
  if (status === "in_progress" || completed) {
    menu.push({ label: dict.goals.editGoal, icon: Pencil, onClick: () => onEdit(goal) });
  }
  menu.push({ label: dict.goals.viewHistory, icon: HistoryIcon, onClick: () => onHistory(goal) });
  if (status === "in_progress" || completed) {
    menu.push({ label: dict.goals.cancelGoal, icon: XCircle, onClick: () => onCancel(goal), danger: true });
  }
  menu.push({ label: dict.goals.deleteGoal, icon: Trash2, onClick: () => onDelete(goal), danger: true });

  const badge = (() => {
    if (achieved) {
      return (
        <span className="flex items-center gap-1 rounded-full bg-primary px-space-xs py-0.5 font-label-sm text-label-sm font-bold text-on-primary">
          <Trophy className="h-3.5 w-3.5" />
          {dict.goals.statusAchieved}
        </span>
      );
    }
    if (completed) {
      return (
        <span className="flex items-center gap-1 rounded-full bg-secondary-container px-space-xs py-0.5 font-label-sm text-label-sm font-bold text-on-secondary-container">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {dict.goals.statusCompleted}
        </span>
      );
    }
    if (canceled) {
      return (
        <span className="rounded-full bg-surface-container px-space-xs py-0.5 font-label-sm text-label-sm font-semibold text-outline">
          {dict.goals.statusCanceled}
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 rounded-full bg-secondary-container px-space-xs py-0.5 font-label-sm text-label-sm font-semibold text-on-secondary-container">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
        {dict.goals.statusInProgress}
      </span>
    );
  })();

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-shadow hover:shadow-md ${
        canceled ? "opacity-85" : ""
      } ${achieved ? "ring-1 ring-primary/30" : ""}`}
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-space-md">
          <div className="flex min-w-0 items-center gap-space-sm">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                canceled
                  ? "bg-surface-container text-outline"
                  : reached
                    ? "bg-secondary-container text-primary"
                    : "bg-secondary-container text-on-secondary-container"
              }`}
            >
              <CategoryIcon name={goal.icon} className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h2
                className={`truncate font-headline-sm text-headline-sm font-bold leading-tight text-on-surface ${
                  canceled ? "line-through" : ""
                }`}
                title={goal.name}
              >
                {goal.name}
              </h2>
              {goal.description && (
                <p className="truncate font-body-sm text-body-sm text-outline" title={goal.description}>
                  {goal.description}
                </p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-space-xs">
            {badge}
            <GoalMenu items={menu} title={dict.goals.optionsTitle} />
          </div>
        </div>

        {/* Amounts */}
        <div className="mt-space-lg">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-space-sm">
            <div className={canceled ? "text-outline" : "text-on-surface"}>
              <span
                className={`font-metric-tabular text-metric-tabular tabular-nums ${
                  canceled ? "line-through" : ""
                }`}
              >
                {formatAmount(current)}
              </span>
              <span className="ms-1 font-label-lg text-label-lg font-semibold text-outline">
                {dict.common.currency}
              </span>
            </div>
            <div className="font-label-md text-label-md text-outline">
              {dict.goals.targetPrefix}{" "}
              <span className={canceled ? "" : "font-semibold text-on-surface"}>
                {formatAmount(target)} {dict.common.currency}
              </span>
            </div>
          </div>

          <AnimatedProgressBar
            percentage={pctRaw}
            className="mt-space-sm h-2.5 w-full overflow-hidden rounded-full bg-surface-container"
            barClassName={`h-full rounded-full ${canceled ? "bg-outline" : "bg-primary"}`}
          />

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1">
            <span
              className={`font-label-sm text-label-sm font-bold ${
                canceled ? "text-outline" : "text-primary"
              }`}
            >
              {pct}%
            </span>
            <span className="font-label-sm text-label-sm text-outline">
              {reached
                ? dict.goals.targetReached
                : t(dict.goals.remainingPrefix, {
                    amount: formatAmount(remaining),
                    currency: dict.common.currency,
                  })}
            </span>
          </div>
        </div>

        {/* Status notes */}
        {achieved && (
          <div className="mt-space-md flex items-center gap-space-xs rounded bg-secondary-container/50 p-space-xs px-space-sm font-body-sm text-body-sm text-on-secondary-container">
            <Trophy className="h-4 w-4 shrink-0 text-primary" />
            <span>
              {t(dict.goals.achievedOn, { date: formatShortDate(goal.updated_at, locale) })}
            </span>
          </div>
        )}
        {canceled && (
          <div className="mt-space-md flex items-center gap-space-xs rounded bg-surface-container p-space-xs px-space-sm font-body-sm text-body-sm text-on-surface-variant">
            <Info className="h-4 w-4 shrink-0 text-outline" />
            <span>
              {t(dict.goals.fundsReturnedOn, { date: formatShortDate(goal.updated_at, locale) })}
            </span>
          </div>
        )}
        {completed && (
          <div className="mt-space-md flex items-center gap-space-xs rounded bg-secondary-container/50 p-space-xs px-space-sm font-body-sm text-body-sm text-on-secondary-container">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
            <span>{dict.goals.readyToAchieveNote}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-space-lg pt-space-md">
        {status === "in_progress" && (
          <div className="flex w-full items-center gap-space-sm">
            <button
              type="button"
              onClick={() => onAdd(goal)}
              className="flex h-10 flex-1 items-center justify-center gap-1 sm:gap-space-xs rounded-lg bg-primary px-2 font-label-md sm:font-label-lg text-xs sm:text-label-lg font-semibold text-on-primary transition-colors hover:bg-primary-container"
            >
              <Plus className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
              <span>{dict.goals.addMoney}</span>
            </button>
            <button
              type="button"
              onClick={() => onWithdraw(goal)}
              disabled={current <= 0}
              className="flex h-10 flex-1 items-center justify-center gap-1 sm:gap-space-xs rounded-lg bg-surface-container px-2 font-label-md sm:font-label-lg text-xs sm:text-label-lg font-semibold text-on-surface transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowDown className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
              <span>{dict.goals.withdraw}</span>
            </button>
          </div>
        )}

        {completed && (
          <div className="flex w-full items-center gap-space-sm">
            <button
              type="button"
              onClick={() => onAchieve(goal)}
              className="flex h-10 flex-1 items-center justify-center gap-1 sm:gap-space-xs rounded-lg bg-primary px-2 font-label-md sm:font-label-lg text-xs sm:text-label-lg font-semibold text-on-primary transition-colors hover:bg-primary-container"
            >
              <Trophy className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
              <span>{dict.goals.markAsAchieved}</span>
            </button>
            <button
              type="button"
              onClick={() => onWithdraw(goal)}
              className="flex h-10 flex-1 items-center justify-center gap-1 sm:gap-space-xs rounded-lg bg-surface-container px-2 font-label-md sm:font-label-lg text-xs sm:text-label-lg font-semibold text-on-surface transition-colors hover:bg-surface-container-high"
            >
              <ArrowDown className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
              <span>{dict.goals.withdraw}</span>
            </button>
          </div>
        )}

        {achieved && (
          <button
            type="button"
            onClick={() => onHistory(goal)}
            className="flex h-10 w-full items-center justify-center gap-space-xs rounded-lg bg-surface-container font-label-lg text-label-lg font-semibold text-on-surface transition-colors hover:bg-surface-container-high"
          >
            <HistoryIcon className="h-5 w-5" />
            <span>{dict.goals.viewHistory}</span>
          </button>
        )}

        {canceled && (
          <button
            type="button"
            onClick={() => onReactivate(goal)}
            disabled={busy}
            className="flex h-10 w-full items-center justify-center gap-space-xs rounded-lg bg-surface-container font-label-lg text-label-lg font-semibold text-on-surface transition-colors hover:bg-surface-container-high disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <RotateCcw className="h-5 w-5" />}
            <span>{dict.goals.reactivateGoal}</span>
          </button>
        )}
      </div>
    </motion.article>
  );
}
