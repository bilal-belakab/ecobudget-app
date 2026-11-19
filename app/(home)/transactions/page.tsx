"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  X,
} from "lucide-react";

import { ConfirmDialog } from "@/components/transactions/confirm-dialog";
import { TransactionModal } from "@/components/transactions/transaction-modal";
import {
  TransactionsTable,
  type SortDir,
  type SortKey,
} from "@/components/transactions/transactions-table";
import { getErrorMessage } from "@/lib/api/client";
import { getCategories } from "@/lib/api/categories";
import { getUser } from "@/lib/auth";
import {
  deleteTransaction,
  getTransactionById,
  getTransactionSummary,
} from "@/lib/api/transactions";
import { currentMonth, formatAmount, monthLabel, shiftMonth } from "@/lib/format";
import type {
  Category,
  Transaction,
  TransactionSummary,
  TransactionType,
} from "@/types/finance";

type TypeFilter = "all" | TransactionType;

const TYPE_LABEL: Record<TypeFilter, string> = {
  all: "All Types",
  income: "Income",
  expense: "Expenses",
};

export default function TransactionsPage() {
  // ---- data ----
  const [month, setMonth] = useState(currentMonth());
  const [summary, setSummary] = useState<TransactionSummary | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // First month the user can browse = month the account was created
  const [minMonth, setMinMonth] = useState(currentMonth());

  // ---- filters / sorting ----
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // ---- modals ----
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [editLoadingId, setEditLoadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  // Account creation month ("YYYY-MM", local time) = first month that can be browsed
  useEffect(() => {
    const created = (getUser() as { created_at?: string } | null)?.created_at;
    if (!created) return;
    const d = new Date(created);
    if (!Number.isNaN(d.getTime())) {
      setMinMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
  }, []);

  // Categories: load once
  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {
        /* the modal and filter simply stay empty; the summary error banner covers API outages */
      });
  }, []);

  // Monthly summary: reload when the month changes or after a create/update/delete
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getTransactionSummary(month)
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, "Could not load transactions."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [month, reloadKey]);

  const all = summary?.transactions ?? [];
  const incomeCount = all.filter((t) => t.type === "income").length;
  const expenseCount = all.filter((t) => t.type === "expense").length;

  const rows = useMemo(() => {
    const filtered = all.filter(
      (t) =>
        (typeFilter === "all" || t.type === typeFilter) &&
        (!categoryFilter || t.category.id === categoryFilter)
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
  // Only the current month can be changed; older months are read-only
  const isReadOnly = !isCurrentMonth;
  const canGoBack = month > minMonth;
  const canGoForward = month < currentMonth();
  const hasActiveFilters = typeFilter !== "all" || !!categoryFilter || !isCurrentMonth;

  // Category dropdown only shows categories that match the type filter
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

  function clearAll() {
    setTypeFilter("all");
    setCategoryFilter("");
    setMonth(currentMonth());
  }

  function openCreate() {
    if (isReadOnly) return;
    setEditing(null);
    setModalOpen(true);
  }

  async function openEdit(t: Transaction) {
    if (isReadOnly) return;
    setEditLoadingId(t.id);
    try {
      // fetch the latest version of the transaction before editing
      const fresh = await getTransactionById(t.id);
      setEditing(fresh);
    } catch {
      setEditing(t); // fall back to the row data
    } finally {
      setEditLoadingId(null);
      setModalOpen(true);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteTransaction(deleteTarget.id);
      setDeleteTarget(null);
      reload();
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

  return (
    <div className="flex w-full flex-col">
      {/* Header */}
      <div className="mb-space-lg flex flex-col justify-between gap-space-md md:flex-row md:items-end">
        <div>
          <h1 className="font-headline-lg text-headline-lg font-bold tracking-tight text-on-surface">
            Transactions
          </h1>
          <p className="mt-1 font-body-md text-body-md text-on-surface-variant">
            Detailed ledger of all your cashflow operations, category distributions, and statements.
          </p>
        </div>
        {!isReadOnly && (
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-space-xs rounded-lg bg-primary px-4 py-2 font-label-md text-label-md font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-container"
          >
            <Plus className="h-5 w-5" />
            <span>Add transaction</span>
          </button>
        )}
      </div>

      {/* Metric cards */}
      <div className="mb-space-lg grid grid-cols-1 gap-space-md md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-md shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">
              Total Inflow ({monthLabel(month)})
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
              <ArrowUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-space-sm flex items-baseline justify-between">
            <span className="font-headline-md text-headline-md font-bold tabular-nums text-on-surface">
              {income > 0 ? "+" : ""}
              {formatAmount(income)}{" "}
              <span className="text-sm font-normal text-on-surface-variant">DZD</span>
            </span>
            <span className="rounded-full bg-secondary-container px-2 py-0.5 text-xs font-semibold text-on-secondary-container">
              {incomeCount} {incomeCount === 1 ? "entry" : "entries"}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-md shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">
              Total Outflow ({monthLabel(month)})
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-error-container text-on-error-container">
              <ArrowDown className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-space-sm flex items-baseline justify-between">
            <span className="font-headline-md text-headline-md font-bold tabular-nums text-on-surface">
              {expenses > 0 ? "-" : ""}
              {formatAmount(expenses)}{" "}
              <span className="text-sm font-normal text-on-surface-variant">DZD</span>
            </span>
            <span className="rounded-full bg-error-container px-2 py-0.5 text-xs font-semibold text-on-error-container">
              {expenseCount} {expenseCount === 1 ? "entry" : "entries"}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-md shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">
              Net Balance Change
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-fixed text-on-primary-fixed">
              <PiggyBank className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-space-sm flex items-baseline justify-between">
            <span
              className={`font-headline-md text-headline-md font-bold tabular-nums ${
                balance < 0 ? "text-error" : "text-primary"
              }`}
            >
              {balance > 0 ? "+" : balance < 0 ? "-" : ""}
              {formatAmount(balance)}{" "}
              <span className="text-sm font-normal text-on-surface-variant">DZD</span>
            </span>
            {savingsRate !== null && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  savingsRate < 0
                    ? "bg-error-container text-on-error-container"
                    : "bg-secondary-container text-on-secondary-container"
                }`}
              >
                {savingsRate.toFixed(1)}% rate
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main card */}
      <div className="flex flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm">
        {/* Filter bar */}
        <div className="flex flex-col gap-space-md bg-surface-container-lowest p-space-md">
          <div className="flex flex-col items-stretch justify-between gap-space-sm lg:flex-row lg:items-center">
            {/* Type pills */}
            <div className="flex w-fit rounded-lg bg-surface-container-low p-1">
              {(
                [
                  ["all", `All (${all.length})`],
                  ["income", `Income (${incomeCount})`],
                  ["expense", `Expenses (${expenseCount})`],
                ] as [TypeFilter, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => changeTypeFilter(value)}
                  className={`rounded-md px-3 py-1 text-xs transition-all ${
                    typeFilter === value
                      ? "bg-surface-container-lowest font-semibold text-primary shadow-sm"
                      : "font-medium text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-space-xs">
              {/* Month stepper */}
              <div className="flex h-10 items-center rounded-lg bg-surface-container-low text-xs font-medium text-on-surface">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => canGoBack && setMonth((m) => shiftMonth(m, -1))}
                  disabled={!canGoBack}
                  className="flex h-10 w-9 items-center justify-center rounded-l-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-outline"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="flex min-w-[9.5rem] items-center justify-center gap-1.5 px-2">
                  <CalendarDays className="h-4 w-4 text-outline" />
                  {monthLabel(month)}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => canGoForward && setMonth((m) => shiftMonth(m, 1))}
                  disabled={!canGoForward}
                  className="flex h-10 w-9 items-center justify-center rounded-r-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-outline"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Category filter */}
              <div className="relative">
                <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                  className="h-10 appearance-none rounded-lg bg-surface-container-low pl-9 pr-9 text-xs font-medium text-on-surface outline-none transition-colors hover:bg-surface-container-high"
                >
                  <option value="">All Categories</option>
                  {filterCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              </div>
            </div>
          </div>

          {/* Active filters */}
          <div className="flex flex-wrap items-center gap-space-xs pt-1">
            <span className="mr-1 font-label-sm text-label-sm text-outline">Active filters:</span>

            <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-high px-2.5 py-1 text-xs font-medium text-on-surface">
              {monthLabel(month)}
              {!isCurrentMonth && (
                <button
                  type="button"
                  aria-label="Reset month"
                  onClick={() => setMonth(currentMonth())}
                  className="flex items-center hover:text-error"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-high px-2.5 py-1 text-xs font-medium text-on-surface">
              {TYPE_LABEL[typeFilter]}
              {typeFilter !== "all" && (
                <button
                  type="button"
                  aria-label="Clear type filter"
                  onClick={() => changeTypeFilter("all")}
                  className="flex items-center hover:text-error"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </span>

            {selectedCategory && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-high px-2.5 py-1 text-xs font-medium text-on-surface">
                {selectedCategory.name}
                <button
                  type="button"
                  aria-label="Clear category filter"
                  onClick={() => setCategoryFilter("")}
                  className="flex items-center hover:text-error"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="ml-1 font-label-sm text-label-sm text-primary hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {isReadOnly && (
          <div className="mx-space-md mb-space-sm flex items-center gap-2 rounded-lg bg-surface-container-low px-space-md py-space-sm font-body-sm text-body-sm text-on-surface-variant">
            <Lock className="h-4 w-4 shrink-0" />
            <span>{monthLabel(month)} is a past month: transactions are read-only.</span>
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
              Couldn&apos;t load transactions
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
              <span>Try again</span>
            </button>
          </div>
        ) : all.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-space-md py-20 text-center">
            <div className="relative mb-space-md">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-secondary-container/50 text-primary shadow-inner">
                <Receipt className="h-12 w-12" />
              </div>
              <div className="absolute -right-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest text-primary-container shadow">
                <Leaf className="h-4 w-4" />
              </div>
            </div>
            <h3 className="mb-space-xs font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
              No transactions in {monthLabel(month)}
            </h3>
            <p className="mx-auto mb-space-lg max-w-md font-body-md text-body-md text-on-surface-variant">
              {isReadOnly
                ? "Past months can't be changed, so transactions can't be added here."
                : "Start tracking your spending and income by recording your first transaction."}
            </p>
            {!isReadOnly && (
              <button
                type="button"
                onClick={openCreate}
                className="flex items-center gap-space-xs rounded-lg bg-primary px-space-md py-2.5 font-semibold text-on-primary shadow-md transition-all hover:bg-primary-container"
              >
                <Plus className="h-5 w-5" />
                <span>Add transaction</span>
              </button>
            )}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-space-md py-16 text-center">
            <h3 className="mb-space-xs font-headline-sm text-headline-sm font-semibold text-on-surface">
              No transactions match your filters
            </h3>
            <button
              type="button"
              onClick={clearAll}
              className="font-label-lg text-label-lg text-primary hover:underline"
            >
              Clear all filters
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
              onDelete={(t) => {
                if (isReadOnly) return;
                setDeleteError(null);
                setDeleteTarget(t);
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
        title="Delete transaction?"
        message={
          deleteTarget
            ? `“${deleteTarget.description}” (${formatAmount(deleteTarget.amount)} DZD) will be permanently removed.`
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