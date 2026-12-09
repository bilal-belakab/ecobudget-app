"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Leaf,
  Lock,
  PiggyBank,
  Plus,
  Receipt,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { AnimatedNumber, SPRING_SNAPPY, StaggerContainer, StaggerItem } from "@/components/motion/primitives";
import { ConfirmDialog } from "@/components/transactions/confirm-dialog";
import { TransactionModal } from "@/components/transactions/transaction-modal";
import {
  TransactionsTable,
  type SortDir,
  type SortKey,
} from "@/components/transactions/transactions-table";
import { useLanguage } from "@/context/language-context";
import { useUndo } from "@/context/undo-context";
import { getCategories } from "@/lib/api/categories";
import { getErrorMessage } from "@/lib/api/client";
import {
  createTransaction,
  deleteTransaction,
  getTransactionById,
  getTransactionSummary,
} from "@/lib/api/transactions";
import { getUser } from "@/lib/auth";
import { currentMonth, formatAmount, monthLabel, shiftMonth } from "@/lib/format";
import type {
  Category,
  Transaction,
  TransactionSummary,
  TransactionType,
} from "@/types/finance";

type TypeFilter = "all" | TransactionType;

function TransactionsContent() {
  const searchParams = useSearchParams();
  const searchCategory = searchParams.get("category") ?? "";
  const searchMonth = searchParams.get("month");
  const { showUndo } = useUndo();
  const { locale, dict, t, categoryLabel } = useLanguage();

  // ---- data ----
  const [month, setMonth] = useState(() => searchMonth || currentMonth());
  const [summary, setSummary] = useState<TransactionSummary | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [minMonth, setMinMonth] = useState(currentMonth());

  // ---- filters / sorting ----
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState(searchCategory);
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  useEffect(() => {
    if (!searchCategory) {
      setCategoryFilter("");
      return;
    }
    const match = categories.find(
      (c) => c.id === searchCategory || c.name.toLowerCase() === searchCategory.toLowerCase()
    );
    setCategoryFilter(match ? match.id : searchCategory);
  }, [searchCategory, categories]);

  useEffect(() => {
    if (searchMonth) {
      setMonth(searchMonth);
    }
  }, [searchMonth]);

  // ---- modals ----
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [editLoadingId, setEditLoadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    const created = (getUser() as { created_at?: string } | null)?.created_at;
    if (!created) return;
    const d = new Date(created);
    if (!Number.isNaN(d.getTime())) {
      setMinMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
  }, []);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getTransactionSummary(month)
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, dict.transactions.loadErrorFallback));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [month, reloadKey, dict.transactions.loadErrorFallback]);

  const all = summary?.transactions ?? [];
  const incomeCount = all.filter((item) => item.type === "income").length;
  const expenseCount = all.filter((item) => item.type === "expense").length;

  const rows = useMemo(() => {
    const filtered = all.filter(
      (item) =>
        (typeFilter === "all" || item.type === typeFilter) &&
        (!categoryFilter || item.category?.id === categoryFilter)
    );
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) =>
      sortKey === "amount"
        ? (Number(a.amount) - Number(b.amount)) * dir
        : (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir
    );
  }, [all, typeFilter, categoryFilter, sortKey, sortDir]);

  const selectedCategory = categories.find((c) => c.id === categoryFilter);
  const isCurrentMonth = month === currentMonth();
  const isReadOnly = !isCurrentMonth;
  const canGoBack = month > minMonth;
  const canGoForward = month < currentMonth();

  const filterCategories = categories.filter(
    (c) => typeFilter === "all" || c.type === typeFilter
  );

  function changeTypeFilter(next: TypeFilter) {
    setTypeFilter(next);
    if (
      next !== "all" &&
      selectedCategory &&
      selectedCategory.type !== next
    ) {
      setCategoryFilter("");
    }
  }

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  function updateMonth(next: string) {
    setMonth(next);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.set("month", next);
      const qs = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    }
  }

  function clearAll() {
    setTypeFilter("all");
    setCategoryFilter("");
    setMonth(currentMonth());
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.delete("category");
      params.delete("month");
      const qs = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    }
  }

  function openCreate() {
    if (isReadOnly) return;
    setEditing(null);
    setModalOpen(true);
  }

  async function openEdit(tx: Transaction) {
    if (isReadOnly) return;
    setEditLoadingId(tx.id);
    try {
      const fresh = await getTransactionById(tx.id);
      setEditing(fresh);
    } catch {
      setEditing(tx);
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
      await deleteTransaction(target.id);
      window.dispatchEvent(new CustomEvent("ecobudget:data-changed", { detail: { type: "transaction" } }));
      setDeleteTarget(null);
      reload();

      const categoryId = target.category?.id;
      if (categoryId) {
        const displayName = target.name || target.description || dict.transactions.untitled;
        showUndo({
          message: t(dict.transactions.deletedToast, { name: displayName }),
          onUndo: async () => {
            await createTransaction({
              type: target.type,
              amount: Number(target.amount),
              name: target.name || target.description || dict.transactions.untitled,
              description: target.description ?? undefined,
              payment_method: target.payment_method || "cash",
              category_id: categoryId,
            });
            reload();
            window.dispatchEvent(new CustomEvent("ecobudget:data-changed", { detail: { type: "transaction" } }));
          },
        });
      }
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  const income = summary?.income ?? 0;
  const expenses = summary?.expenses ?? 0;
  const balance = summary?.balance ?? 0;
  const savingsRate = income > 0 ? (balance / income) * 100 : null;
  const currentMonthStr = monthLabel(month, locale);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col pb-space-xl">
      {/* Header */}
      <div className="mb-space-lg flex flex-col justify-between gap-space-md sm:flex-row sm:items-end">
        <div>
          <h1 className="font-headline-display text-2xl sm:text-headline-display tracking-tight text-on-surface">
            {dict.transactions.title}
          </h1>
          <p className="mt-1 font-body-md text-sm sm:text-body-md text-on-surface-variant">
            {dict.transactions.subtitle}
          </p>
        </div>
        {!isReadOnly && (
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center justify-center gap-space-xs rounded-lg bg-primary px-4 py-2 font-label-md text-label-md font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-container self-start sm:self-auto shrink-0"
          >
            <Plus className="h-5 w-5" />
            <span>{dict.transactions.addTransaction}</span>
          </button>
        )}
      </div>

      {/* Metric cards */}
      <StaggerContainer className="mb-space-lg grid grid-cols-1 gap-space-md md:grid-cols-3">
        <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-start justify-between">
            <span className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-outline">
              {t(dict.transactions.totalInflow, { month: currentMonthStr })}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
              <ArrowUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-space-md">
            <div className="w-fit font-metric-tabular text-2xl sm:text-metric-tabular font-bold tracking-tight text-on-surface truncate">
              <span dir="ltr">
                {income > 0 ? "+" : ""}
                <AnimatedNumber value={income} format={formatAmount} />
              </span>{" "}
              {dict.common.currency}
            </div>
            <div className="mt-space-xs flex items-center gap-space-xs font-label-md text-label-md text-primary">
              <TrendingUp className="h-4 w-4" />
              <span>
                {incomeCount === 1
                  ? t(dict.transactions.incomeEntryOne, { count: incomeCount })
                  : t(dict.transactions.incomeEntryMany, { count: incomeCount })}
              </span>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-start justify-between">
            <span className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-outline">
              {t(dict.transactions.totalOutflow, { month: currentMonthStr })}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-error-container text-on-error-container">
              <ArrowDown className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-space-md">
            <div className="w-fit font-metric-tabular text-2xl sm:text-metric-tabular font-bold tracking-tight text-on-surface truncate">
              <span dir="ltr">
                {expenses > 0 ? "-" : ""}
                <AnimatedNumber value={expenses} format={formatAmount} />
              </span>{" "}
              {dict.common.currency}
            </div>
            <div className="mt-space-xs flex items-center gap-space-xs font-label-md text-label-md text-error">
              <TrendingDown className="h-4 w-4" />
              <span>
                {expenseCount === 1
                  ? t(dict.transactions.expenseEntryOne, { count: expenseCount })
                  : t(dict.transactions.expenseEntryMany, { count: expenseCount })}
              </span>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-start justify-between">
            <span className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-outline">
              {dict.transactions.netBalanceChange}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-fixed text-on-primary-fixed">
              <PiggyBank className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-space-md">
            <div
              className={`w-fit font-metric-tabular text-2xl sm:text-metric-tabular font-bold tracking-tight truncate ${
                balance < 0 ? "text-error" : "text-on-surface"
              }`}
            >
              <span dir="ltr">
                {balance > 0 ? "+" : balance < 0 ? "-" : ""}
                <AnimatedNumber value={Math.abs(balance)} format={formatAmount} />
              </span>{" "}
              {dict.common.currency}
            </div>
            <div className="mt-space-xs flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant">
              {savingsRate !== null ? (
                <>
                  <span
                    className={`font-semibold ${savingsRate < 0 ? "text-error" : "text-primary"}`}
                  >
                    <AnimatedNumber value={savingsRate} format={(v) => v.toFixed(1)} />%
                  </span>
                  <span>{dict.transactions.ofIncomeSaved}</span>
                </>
              ) : (
                <span className="text-outline">{dict.transactions.noIncomeThisMonth}</span>
              )}
            </div>
          </div>
        </StaggerItem>
      </StaggerContainer>

      {/* Main card */}
      <div className="flex flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm">
        {/* Filter bar */}
        <div className="flex flex-col gap-space-md bg-surface-container-lowest p-space-md">
          <div className="flex flex-col items-stretch justify-between gap-space-sm lg:flex-row lg:items-center">
            {/* Type pills */}
            <div className="flex w-full sm:w-fit overflow-x-auto rounded-lg bg-surface-container-low p-1">
              {(
                [
                  ["all", t(dict.transactions.filterAll, { count: all.length })],
                  ["income", t(dict.transactions.filterIncome, { count: incomeCount })],
                  ["expense", t(dict.transactions.filterExpenses, { count: expenseCount })],
                ] as [TypeFilter, string][]
              ).map(([value, label]) => {
                const active = typeFilter === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => changeTypeFilter(value)}
                    className={`relative rounded-md px-3 py-1 text-xs whitespace-nowrap transition-colors ${
                      active
                        ? "font-semibold text-primary"
                        : "font-medium text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="transactions-type-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-md bg-surface-container-lowest shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-space-xs w-full sm:w-auto">
              {/* Category filter */}
              <div className="relative flex-1 sm:flex-initial">
                <Filter className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCategoryFilter(val);
                    if (typeof window !== "undefined") {
                      const params = new URLSearchParams(window.location.search);
                      if (val) {
                        params.set("category", val);
                      } else {
                        params.delete("category");
                      }
                      const qs = params.toString();
                      window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
                    }
                  }}
                  aria-label={dict.transactions.filterByCategory}
                  className="h-10 w-full appearance-none rounded-lg bg-surface-container-low ps-9 pe-9 text-xs font-medium text-on-surface outline-none transition-colors hover:bg-surface-container-high"
                >
                  <option value="">{dict.transactions.allCategories}</option>
                  {filterCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {categoryLabel(c.name, c.is_default)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              </div>

              {/* Month stepper */}
              <div className="flex h-10 items-center rounded-lg bg-surface-container-low text-xs font-medium text-on-surface flex-1 sm:flex-initial justify-between sm:justify-start">
                <button
                  type="button"
                  aria-label={dict.dashboard.previousMonth}
                  onClick={() => canGoBack && updateMonth(shiftMonth(month, -1))}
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
                  onClick={() => canGoForward && updateMonth(shiftMonth(month, 1))}
                  disabled={!canGoForward}
                  className="flex h-10 w-9 items-center justify-center rounded-e-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-outline"
                >
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {isReadOnly && (
          <div className="mx-space-md mb-space-sm flex items-center gap-2 rounded-lg bg-surface-container-low px-space-md py-space-sm font-body-sm text-body-sm text-on-surface-variant">
            <Lock className="h-4 w-4 shrink-0" />
            <span>
              {t(dict.transactions.pastMonthReadOnly, { month: currentMonthStr })}
            </span>
          </div>
        )}

        {/* Content states */}
        {loading && !summary ? (
          <div className="flex flex-col gap-3 px-space-md pb-space-lg">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-surface-container-low" />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center px-space-md py-20 text-center">
            <div className="mb-space-md flex h-16 w-16 items-center justify-center rounded-full bg-error-container text-error">
              <AlertCircle className="h-8 w-8" />
            </div>
            <h3 className="mb-space-xs font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
              {dict.transactions.loadErrorTitle}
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
          <div className="flex flex-col items-center justify-center px-space-md py-20 text-center">
            <div className="relative mb-space-md">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-secondary-container/50 text-primary shadow-inner">
                <Receipt className="h-12 w-12" />
              </div>
              <div className="absolute -end-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest text-primary-container shadow">
                <Leaf className="h-4 w-4" />
              </div>
            </div>
            <h3 className="mb-space-xs font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
              {t(dict.transactions.emptyTitle, { month: currentMonthStr })}
            </h3>
            <p className="mx-auto mb-space-lg max-w-md font-body-md text-body-md text-on-surface-variant">
              {isReadOnly
                ? dict.transactions.emptyReadOnly
                : dict.transactions.emptyWritable}
            </p>
            {!isReadOnly && (
              <button
                type="button"
                onClick={openCreate}
                className="flex items-center gap-space-xs rounded-lg bg-primary px-space-md py-2.5 font-semibold text-on-primary shadow-md transition-all hover:bg-primary-container"
              >
                <Plus className="h-5 w-5" />
                <span>{dict.transactions.addTransaction}</span>
              </button>
            )}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-space-md py-16 text-center">
            <h3 className="mb-space-xs font-headline-sm text-headline-sm font-semibold text-on-surface">
              {dict.transactions.noMatchingTitle}
            </h3>
            <button
              type="button"
              onClick={clearAll}
              className="font-label-lg text-label-lg text-primary hover:underline"
            >
              {dict.transactions.clearAllFilters}
            </button>
          </div>
        ) : (
          <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <TransactionsTable
              key={`${month}-${typeFilter}-${categoryFilter}`}
              rows={rows}
              sortKey={sortKey}
              sortDir={sortDir}
              onSort={handleSort}
              onEdit={openEdit}
              onDelete={(tx) => {
                if (isReadOnly) return;
                setDeleteError(null);
                setDeleteTarget(tx);
              }}
              editingId={editLoadingId}
              readOnly={isReadOnly}
            />
          </div>
        )}
      </div>

      {/* Add / Edit modal */}
      <TransactionModal
        open={modalOpen}
        categories={categories}
        transaction={editing}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={dict.transactions.deleteTitle}
        message={
          deleteTarget
            ? t(dict.transactions.deleteMessage, {
                name: deleteTarget.name || deleteTarget.description || dict.transactions.untitled,
                amount: formatAmount(deleteTarget.amount),
                currency: dict.common.currency,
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

export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1440px] space-y-space-md pb-space-xl">
          <div className="h-14 w-64 animate-pulse rounded-xl bg-surface-container-low" />
          <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-3">
            <div className="h-32 animate-pulse rounded-xl bg-surface-container-lowest" />
            <div className="h-32 animate-pulse rounded-xl bg-surface-container-lowest" />
            <div className="h-32 animate-pulse rounded-xl bg-surface-container-lowest" />
          </div>
          <div className="h-96 animate-pulse rounded-xl bg-surface-container-lowest" />
        </div>
      }
    >
      <TransactionsContent />
    </Suspense>
  );
}
