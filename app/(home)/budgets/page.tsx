"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Lock,
  PieChart,
  Plus,
  RefreshCw,
  Search,
  TriangleAlert,
  Wallet,
} from "lucide-react";

import { BudgetCard, type BudgetStatus } from "@/components/budgets/budget-card";
import { BudgetModal } from "@/components/budgets/budget-modal";
import { AnimatedNumber, AnimatedProgressBar, SPRING_SNAPPY } from "@/components/motion/primitives";
import { ConfirmDialog } from "@/components/transactions/confirm-dialog";
import { useLanguage } from "@/context/language-context";
import { useUndo } from "@/context/undo-context";
import { createBudget, deleteBudget, getBudgetById, getBudgets } from "@/lib/api/budgets";
import { getCategories } from "@/lib/api/categories";
import { getErrorMessage } from "@/lib/api/client";
import { getUser } from "@/lib/auth";
import { currentMonth, formatAmount, monthLabel, shiftMonth } from "@/lib/format";
import type { Budget, BudgetBase, Category } from "@/types/finance";

type Filter = "all" | BudgetStatus;

function getStatus(b: Budget, threshold: number): BudgetStatus {
  if (b.remaining < 0) return "exceeded";
  if (b.alert_triggered || b.percentage >= threshold) return "warning";
  return "healthy";
}

/** Days left in the selected month (0 for past months, whole month for future months) */
function daysLeft(month: string): number {
  const [y, m] = month.split("-").map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const now = new Date();
  const thisMonth = currentMonth();
  if (month < thisMonth) return 0;
  if (month > thisMonth) return lastDay;
  return lastDay - now.getDate();
}

export default function BudgetsPage() {
  const { showUndo } = useUndo();
  const { locale, dict, t, categoryLabel } = useLanguage();

  const [month, setMonth] = useState(currentMonth());
  const [budgets, setBudgets] = useState<Budget[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [threshold, setThreshold] = useState(80);
  const [minMonth, setMinMonth] = useState(currentMonth());

  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetBase | Budget | null>(null);
  const [editLoadingId, setEditLoadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    const user = getUser();
    setThreshold(user?.default_alert_threshold ?? 80);

    const created = (user as { created_at?: string } | null)?.created_at;
    if (created) {
      const d = new Date(created);
      if (!Number.isNaN(d.getTime())) {
        setMinMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
      }
    }
  }, []);

  useEffect(() => {
    getCategories("expense")
      .then((data) => {
        setCategories(data.filter((c) => c.type === "expense"));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getBudgets(month)
      .then((data) => {
        if (!cancelled) setBudgets(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, dict.budgets.loadErrorFallback));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [month, reloadKey, dict.budgets.loadErrorFallback]);

  const all = budgets ?? [];

  const isPastMonth = month < currentMonth();
  const canGoBack = month > minMonth;

  const withStatus = useMemo(
    () => all.map((b) => ({ budget: b, status: getStatus(b, threshold) })),
    [all, threshold]
  );

  const counts = {
    all: withStatus.length,
    healthy: withStatus.filter((x) => x.status === "healthy").length,
    warning: withStatus.filter((x) => x.status === "warning").length,
    exceeded: withStatus.filter((x) => x.status === "exceeded").length,
  };

  const q = query.trim().toLowerCase();
  const visible = withStatus.filter((x) => {
    const raw = x.budget.category.name.toLowerCase();
    const localized = categoryLabel(
      x.budget.category.name,
      x.budget.category.is_default
    ).toLowerCase();
    return (
      (filter === "all" || x.status === filter) &&
      (raw.includes(q) || localized.includes(q))
    );
  });

  // ---- hero numbers ----
  const totalLimit = all.reduce((sum, b) => sum + Number(b.monthly_limit), 0);
  const totalSpent = all.reduce((sum, b) => sum + Number(b.spent), 0);
  const totalRemaining = totalLimit - totalSpent;
  const overallPct = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;

  const overall: { label: string; className: string; bar: string } =
    totalRemaining < 0
      ? { label: dict.budgets.overBudget, className: "border-red-200 bg-red-100 text-red-800 dark:border-red-900/50 dark:bg-red-950/60 dark:text-red-300", bar: "bg-error" }
      : overallPct >= 100
        ? { label: dict.budgets.budgetFullyUsed, className: "border-red-200 bg-red-100 text-red-800 dark:border-red-900/50 dark:bg-red-950/60 dark:text-red-300", bar: "bg-error" }
        : overallPct >= threshold
          ? { label: dict.budgets.needsAttention, className: "border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/60 dark:text-amber-300", bar: "bg-amber-500" }
          : { label: dict.budgets.onTrack, className: "border-green-200 bg-green-100 text-green-800 dark:border-teal-800/50 dark:bg-teal-950/60 dark:text-teal-300", bar: "bg-primary" };

  function openCreate() {
    if (isPastMonth) return;
    setEditing(null);
    setModalOpen(true);
  }

  async function openEdit(b: Budget) {
    if (isPastMonth) return;
    setEditLoadingId(b.id);
    try {
      setEditing(await getBudgetById(b.id));
    } catch {
      setEditing(b);
    } finally {
      setEditLoadingId(null);
      setModalOpen(true);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteBudget(target.id);
      window.dispatchEvent(new CustomEvent("ecobudget:data-changed", { detail: { type: "budget" } }));
      setDeleteTarget(null);
      reload();

      const catName = categoryLabel(target.category.name, target.category.is_default);
      showUndo({
        message: t(dict.budgets.deletedToast, { category: catName }),
        onUndo: async () => {
          await createBudget({
            category_id: target.category.id,
            month: target.month.slice(0, 7),
            monthly_limit: Number(target.monthly_limit),
            alert_enabled: target.alert_enabled,
          });
          reload();
          window.dispatchEvent(new CustomEvent("ecobudget:data-changed", { detail: { type: "budget" } }));
        },
      });
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  const filterButtons: [Filter, string][] = [
    ["all", t(dict.budgets.filterAll, { count: counts.all })],
    ["healthy", t(dict.budgets.filterHealthy, { count: counts.healthy })],
    ["warning", t(dict.budgets.filterWarning, { count: counts.warning })],
    ["exceeded", t(dict.budgets.filterExceeded, { count: counts.exceeded })],
  ];

  const currentMonthStr = monthLabel(month, locale);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col pb-space-xl">
      {/* Header */}
      <div className="mb-space-lg flex flex-col justify-between gap-space-md pt-space-xs sm:flex-row sm:items-end">
        <div className="flex flex-col">
          <h1 className="font-headline-display text-2xl sm:text-headline-display leading-tight tracking-tight text-on-surface">
            {dict.budgets.title}
          </h1>
          <p className="mt-1 max-w-2xl font-body-md text-sm sm:text-body-md text-on-surface-variant">
            {dict.budgets.subtitle}
          </p>
        </div>
        {!isPastMonth && (
          <button
            type="button"
            onClick={openCreate}
            className="flex h-10 shrink-0 items-center gap-1.5 self-start rounded-xl bg-primary px-space-md text-on-primary shadow-md transition-all hover:bg-primary-container sm:self-auto"
          >
            <Plus className="h-5 w-5" />
            <span className="font-label-lg text-label-lg font-bold">{dict.budgets.newBudget}</span>
          </button>
        )}
      </div>

      {/* Hero summary */}
      {all.length > 0 && !error && (
        <div className="relative mb-space-lg overflow-hidden rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-space-lg shadow-sm">
          <div className="pointer-events-none absolute end-0 top-0 -me-20 -mt-20 h-96 w-96 rounded-full bg-gradient-to-bl from-primary/5 via-secondary-container/10 to-transparent" />
          <div className="relative z-10">
            <div className="mb-space-md flex flex-col justify-between gap-space-sm sm:flex-row sm:items-center">
              <div className="flex items-center gap-space-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container">
                  <Wallet className="h-5 w-5" />
                </div>
                <span className="font-headline-md text-lg sm:text-headline-md font-bold text-on-surface">
                  {dict.budgets.totalMonthlyBudget}{" "}
                  <span className="whitespace-nowrap">
                    {formatAmount(totalLimit)} {dict.common.currency}
                  </span>
                </span>
              </div>
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-label-md text-label-md font-semibold self-start sm:self-auto ${overall.className}`}
              >
                <TriangleAlert className="h-4 w-4" />
                <span>{overall.label}</span>
              </div>
            </div>

            <div className="my-space-md grid grid-cols-2 gap-space-md sm:grid-cols-3">
              <div>
                <span className="block font-label-md text-label-md text-outline">
                  {dict.budgets.spent}
                </span>
                <span className="mt-0.5 block whitespace-nowrap font-headline-lg text-xl sm:text-headline-lg font-bold text-on-surface truncate">
                  <AnimatedNumber value={totalSpent} format={formatAmount} /> {dict.common.currency}
                </span>
              </div>
              <div>
                <span className="block font-label-md text-label-md text-outline truncate">
                  {totalRemaining < 0 ? dict.budgets.overBudgetBy : dict.budgets.remaining}
                </span>
                <span
                  className={`mt-0.5 block whitespace-nowrap font-headline-lg text-xl sm:text-headline-lg font-bold truncate ${
                    totalRemaining < 0 ? "text-error" : "text-primary"
                  }`}
                >
                  <AnimatedNumber value={Math.abs(totalRemaining)} format={formatAmount} />{" "}
                  {dict.common.currency}
                </span>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <span className="block font-label-md text-label-md text-outline">
                  {dict.budgets.daysLeftThisMonth}
                </span>
                <div className="mt-0.5 flex items-baseline gap-1">
                  <span className="font-headline-lg text-xl sm:text-headline-lg font-bold text-on-surface">
                    {daysLeft(month)}
                  </span>
                  <span className="font-label-sm text-label-sm font-semibold text-outline">
                    {dict.budgets.days}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-space-sm">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 font-label-sm text-label-sm">
                <span className="font-semibold text-on-surface">
                  {t(dict.budgets.overallProgress, { pct: Math.round(overallPct) })}
                </span>
                <span className="whitespace-nowrap font-medium text-outline">
                  {formatAmount(totalSpent)} / {formatAmount(totalLimit)} {dict.common.currency}
                </span>
              </div>
              <AnimatedProgressBar
                percentage={overallPct}
                className="h-4 w-full overflow-hidden rounded-full bg-surface-container p-0.5"
                barClassName={`h-full rounded-full shadow-sm ${overall.bar}`}
              />
            </div>
          </div>
        </div>
      )}

      {isPastMonth && (
        <div className="mb-space-sm flex items-center gap-2 rounded-lg bg-surface-container-low px-space-md py-space-sm font-body-sm text-body-sm text-on-surface-variant">
          <Lock className="h-4 w-4 shrink-0" />
          <span>{t(dict.budgets.pastMonthReadOnly, { month: currentMonthStr })}</span>
        </div>
      )}

      {/* Filter ribbon */}
      <div className="mb-space-md flex flex-col items-stretch justify-between gap-space-sm rounded-xl bg-surface-container-lowest p-space-md shadow-sm lg:flex-row lg:items-center">
        {/* Status pills */}
        <div className="flex w-full sm:w-fit max-w-full overflow-x-auto rounded-lg bg-surface-container-low p-1">
          {filterButtons.map(([value, label]) => {
            const active = filter === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`relative whitespace-nowrap rounded-md px-3 py-1 text-xs transition-colors ${
                  active
                    ? "font-semibold text-primary"
                    : "font-medium text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="budgets-filter-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-md bg-surface-container-lowest shadow-sm"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-space-xs w-full lg:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:w-64 min-w-[180px]">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.budgets.searchPlaceholder}
              aria-label={dict.budgets.searchAria}
              className="h-10 w-full rounded-lg bg-surface-container-low ps-9 pe-3 text-xs font-medium text-on-surface outline-none transition-colors placeholder:text-outline hover:bg-surface-container-high focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Month stepper */}
          <div className="flex h-10 items-center rounded-lg bg-surface-container-low text-xs font-medium text-on-surface flex-1 sm:flex-initial justify-between sm:justify-start">
            <button
              type="button"
              aria-label={dict.dashboard.previousMonth}
              onClick={() => canGoBack && setMonth((m) => shiftMonth(m, -1))}
              disabled={!canGoBack}
              className="flex h-10 w-9 items-center justify-center rounded-s-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-outline"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </button>
            <span className="flex min-w-[8rem] sm:min-w-[9.5rem] items-center justify-center gap-1.5 px-2">
              <CalendarDays className="h-4 w-4 text-outline" />
              {currentMonthStr}
            </span>
            <button
              type="button"
              aria-label={dict.dashboard.nextMonth}
              onClick={() => setMonth((m) => shiftMonth(m, 1))}
              className="flex h-10 w-9 items-center justify-center rounded-e-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading && !budgets ? (
        <div className="mb-space-lg flex flex-col gap-space-sm">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-surface-container-lowest" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-xl bg-surface-container-lowest px-space-md py-20 text-center shadow-sm">
          <div className="mb-space-md flex h-16 w-16 items-center justify-center rounded-full bg-error-container text-error">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h3 className="mb-space-xs font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
            {dict.budgets.loadErrorTitle}
          </h3>
          <p className="mb-space-lg max-w-md font-body-md text-body-md text-on-surface-variant">
            {error}
          </p>
          <button
            type="button"
            onClick={reload}
            className="flex items-center gap-space-xs rounded-lg bg-primary px-space-md py-2.5 font-semibold text-on-primary shadow-md transition-all hover:bg-primary-container"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{dict.common.tryAgain}</span>
          </button>
        </div>
      ) : all.length === 0 ? (
        <div className="relative flex min-h-[420px] w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-surface-container-lowest p-space-xl shadow-sm">
          <div className="pointer-events-none absolute -end-24 -top-24 h-96 w-96 rounded-full bg-surface-container-low opacity-60" />
          <div className="pointer-events-none absolute -bottom-24 -start-24 h-80 w-80 rounded-full bg-secondary-container/20 opacity-40" />
          <div className="relative z-10 mx-auto flex max-w-lg flex-col items-center text-center">
            <div className="relative mb-space-lg flex items-center justify-center">
              <div className="absolute h-36 w-36 animate-pulse rounded-full bg-surface-container-low" />
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-secondary-container/50 text-primary shadow-sm">
                <PieChart className="h-14 w-14" />
              </div>
            </div>
            <h2 className="mb-space-xs font-headline-lg text-headline-lg font-bold tracking-tight text-on-surface">
              {t(dict.budgets.emptyTitle, { month: currentMonthStr })}
            </h2>
            <p className="mx-auto mb-space-xl max-w-md font-body-lg text-body-lg text-on-surface-variant">
              {isPastMonth
                ? dict.budgets.emptyReadOnly
                : dict.budgets.emptyWritable}
            </p>
            {!isPastMonth && (
              <button
                type="button"
                onClick={openCreate}
                className="group inline-flex items-center justify-center gap-space-sm rounded-lg bg-primary px-space-xl py-3.5 font-label-lg text-label-lg font-semibold text-on-primary shadow-md transition-all hover:bg-primary-container"
              >
                <PieChart className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>{dict.budgets.createFirstBudget}</span>
              </button>
            )}
          </div>
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl bg-surface-container-lowest px-space-md py-16 text-center shadow-sm">
          <h3 className="mb-space-xs font-headline-sm text-headline-sm font-semibold text-on-surface">
            {dict.budgets.noMatchingTitle}
          </h3>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setQuery("");
            }}
            className="font-label-lg text-label-lg text-primary hover:underline"
          >
            {dict.budgets.clearFilters}
          </button>
        </div>
      ) : (
        <div
          className={`mb-space-lg flex flex-col gap-space-sm transition-opacity ${
            loading ? "opacity-60" : ""
          }`}
        >
          <AnimatePresence mode="popLayout">
            {visible.map(({ budget, status }) => (
              <BudgetCard
                key={budget.id}
                budget={budget}
                status={status}
                editing={editLoadingId === budget.id}
                month={month}
                onEdit={openEdit}
                onDelete={(b) => {
                  if (isPastMonth) return;
                  setDeleteError(null);
                  setDeleteTarget(b);
                }}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <BudgetModal
        open={modalOpen}
        categories={categories}
        existing={all}
        month={month}
        budget={editing}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title={dict.budgets.deleteTitle}
        message={
          deleteTarget
            ? t(dict.budgets.deleteMessage, {
                limit: formatAmount(deleteTarget.monthly_limit),
                currency: dict.common.currency,
                category: categoryLabel(
                  deleteTarget.category.name,
                  deleteTarget.category.is_default
                ),
                month: currentMonthStr,
              })
            : ""
        }
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
