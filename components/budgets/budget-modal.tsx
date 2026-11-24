"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AlertCircle, ChevronDown, Loader2, PieChart, X } from "lucide-react";

import { CategoryIcon } from "@/components/transactions/category-icon";
import { DiscardChangesDialog } from "@/components/ui/discard-changes-dialog";
import { createBudget, updateBudget } from "@/lib/api/budgets";
import { getErrorMessage } from "@/lib/api/client";
import { monthLabel } from "@/lib/format";
import type { Budget, BudgetBase, Category } from "@/types/finance";

type BudgetModalProps = {
  open: boolean;
  /** expense categories (from GET /categories?type=expense) */
  categories: Category[];
  /** budgets that already exist in the selected month (to hide their categories) */
  existing: Budget[];
  /** "YYYY-MM" of the month currently shown on the page */
  month: string;
  /** null = create, a budget = edit */
  budget: Budget | BudgetBase | null;
  onClose: () => void;
  onSaved: () => void;
};

type Errors = { category?: string; limit?: string };

const labelClass =
  "mb-1.5 block font-label-md text-label-md font-semibold uppercase tracking-wider text-on-surface-variant";

export function BudgetModal({
  open,
  categories,
  existing,
  month,
  budget,
  onClose,
  onSaved,
}: BudgetModalProps) {
  const isEdit = budget !== null;

  const [categoryId, setCategoryId] = useState("");
  const [limit, setLimit] = useState("");
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showDiscard, setShowDiscard] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (budget) {
      setCategoryId(budget.category.id);
      setLimit(String(Number(budget.monthly_limit)));
      setAlertEnabled(budget.alert_enabled);
    } else {
      setCategoryId("");
      setLimit("");
      setAlertEnabled(true);
    }
    setErrors({});
    setApiError(null);
    setSaving(false);
    setShowDiscard(false);
  }, [open, budget]);

  const isDirty = useMemo(() => {
    if (budget) {
      const initialLimit = String(Number(budget.monthly_limit));
      return (
        categoryId !== budget.category.id ||
        limit !== initialLimit ||
        alertEnabled !== budget.alert_enabled
      );
    }
    return categoryId !== "" || limit.trim() !== "" || !alertEnabled;
  }, [budget, categoryId, limit, alertEnabled]);

  function requestClose() {
    if (saving) return;
    if (isDirty) {
      setShowDiscard(true);
    } else {
      onClose();
    }
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) {
        if (showDiscard) {
          setShowDiscard(false);
        } else {
          requestClose();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saving, isDirty, showDiscard]);

  // Categories to select from: show all expense categories
  const available = useMemo(() => {
    return categories.filter((c) => c.type === "expense");
  }, [categories]);

  function handleLimitChange(raw: string) {
    let v = raw.replace(/[^\d.]/g, "");
    const dot = v.indexOf(".");
    if (dot !== -1) {
      v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, "");
      const [i, d] = v.split(".");
      v = `${i}.${d.slice(0, 2)}`;
    }
    setLimit(v);
    if (errors.limit) setErrors((e) => ({ ...e, limit: undefined }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const next: Errors = {};
    const n = Number(limit);
    if (!isEdit && !categoryId) next.category = "Please choose a category";
    if (!limit || Number.isNaN(n) || n <= 0) next.limit = "Please enter a limit greater than 0";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    setApiError(null);
    try {
      const existingBudget = budget
        ? null
        : existing.find((b) => b.category.id === categoryId);

      if (budget) {
        await updateBudget(budget.id, { monthly_limit: n, alert_enabled: alertEnabled });
      } else if (existingBudget) {
        // If a budget already exists for this category in this month, update it seamlessly
        await updateBudget(existingBudget.id, { monthly_limit: n, alert_enabled: alertEnabled });
      } else {
        await createBudget({
          category_id: categoryId,
          month,
          monthly_limit: n,
          alert_enabled: alertEnabled,
        });
      }
      // Notify the notification system that data changed
      window.dispatchEvent(new CustomEvent("ecobudget:data-changed", { detail: { type: "budget" } }));
      onSaved();
      onClose();
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  const selected = categories.find((c) => c.id === categoryId);
  const forMonth = budget ? budget.month.slice(0, 7) : month;

  return (
    <>
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/70 p-space-md backdrop-blur-sm"
        onMouseDown={(e) => e.target === e.currentTarget && !saving && requestClose()}
      >
        <div
          role="dialog"
          aria-modal="true"
          className="my-auto w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-surface-container-lowest p-5 sm:p-space-xl shadow-2xl animate-in fade-in zoom-in-95 duration-200"
        >
          <div className="flex items-center justify-between pb-space-md">
            <div className="flex items-center gap-space-sm">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
                <PieChart className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-headline-md text-xl sm:text-headline-md font-bold text-on-surface">
                  {isEdit ? "Edit Budget" : "New Category Budget"}
                </h3>
                <p className="font-body-sm text-xs sm:text-body-sm text-outline">
                  For {monthLabel(forMonth)}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close dialog"
              onClick={requestClose}
              disabled={saving}
              className="rounded-lg p-1 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

        <form onSubmit={handleSubmit} noValidate className="mt-space-sm flex flex-col gap-space-md">
          {/* Category */}
          <div>
            <label htmlFor="budget-category" className={labelClass}>
              Category
            </label>

            {isEdit ? (
              <div className="flex h-11 items-center gap-2 rounded-lg bg-surface-container-low px-space-md text-on-surface">
                <span style={{ color: budget.category.color }}>
                  <CategoryIcon name={budget.category.icon} className="h-5 w-5" />
                </span>
                <span className="font-label-lg text-label-lg">{budget.category.name}</span>
              </div>
            ) : available.length === 0 ? (
              <p className="rounded-lg bg-surface-container-low px-space-md py-3 font-body-sm text-body-sm text-on-surface-variant">
                No expense categories found. Please add an expense category in Settings first.
              </p>
            ) : (
              <>
                <div className="relative">
                  {selected && (
                    <span
                      className="pointer-events-none absolute left-space-md top-1/2 -translate-y-1/2"
                      style={{ color: selected.color }}
                    >
                      <CategoryIcon name={selected.icon} className="h-5 w-5" />
                    </span>
                  )}
                  <select
                    id="budget-category"
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      if (errors.category) setErrors((er) => ({ ...er, category: undefined }));
                    }}
                    className={`h-11 w-full appearance-none rounded-lg bg-surface-container-low pr-10 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary/20 ${
                      selected ? "pl-11" : "pl-space-md"
                    } ${errors.category ? "ring-2 ring-error" : ""}`}
                  >
                    <option value="" disabled>
                      Select category
                    </option>
                    {available.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-on-surface-variant" />
                </div>
                {errors.category && (
                  <p className="mt-1.5 flex items-center gap-1.5 px-1 font-body-sm text-body-sm font-medium text-error">
                    <AlertCircle className="h-4 w-4" />
                    {errors.category}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Limit */}
          <div>
            <label htmlFor="budget-limit" className={labelClass}>
              Monthly Spend Limit
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-metric-tabular text-body-lg font-bold text-on-surface-variant">
                DZD
              </span>
              <input
                id="budget-limit"
                type="text"
                inputMode="decimal"
                placeholder="15000"
                value={limit}
                onChange={(e) => handleLimitChange(e.target.value)}
                className={`h-11 w-full rounded-lg bg-surface-container-low pl-14 pr-space-md font-metric-tabular text-body-lg tabular-nums text-on-surface outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.limit ? "ring-2 ring-error" : ""
                }`}
              />
            </div>
            {errors.limit && (
              <p className="mt-1.5 flex items-center gap-1.5 px-1 font-body-sm text-body-sm font-medium text-error">
                <AlertCircle className="h-4 w-4" />
                {errors.limit}
              </p>
            )}
          </div>

          {/* Alerts */}
          <div>
            <span className={labelClass}>Alerts</span>
            <div className="flex items-center justify-between gap-space-md rounded-lg bg-surface-container-low px-space-md py-space-sm">
              <div className="flex flex-col">
                <span className="font-label-lg text-label-lg font-semibold text-on-surface">
                  Alert me about this budget
                </span>
                <span className="font-body-sm text-body-sm text-outline">
                  Get notified when spending gets close to the limit
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={alertEnabled}
                onClick={() => setAlertEnabled((v) => !v)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                  alertEnabled ? "bg-primary" : "bg-outline-variant"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    alertEnabled ? "left-[22px]" : "left-0.5"
                  }`}
                />
              </button>
            </div>
          </div>

          {apiError && (
            <div className="flex items-center gap-2 rounded-lg bg-error-container/40 px-space-md py-space-sm text-error">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="font-body-sm text-body-sm font-medium">{apiError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-space-sm pt-space-md">
            <button
              type="button"
              onClick={requestClose}
              disabled={saving}
              className="rounded-lg px-space-md py-2.5 font-label-lg text-label-lg text-on-surface-variant transition-colors hover:bg-surface-container-high disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || (!isEdit && available.length === 0)}
              className="flex items-center gap-space-xs rounded-lg bg-primary px-space-lg py-2.5 font-label-lg text-label-lg font-semibold text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? "Save changes" : "Establish Budget"}
            </button>
          </div>
        </form>
      </div>
    </div>

    <DiscardChangesDialog
      open={showDiscard}
      onKeepEditing={() => setShowDiscard(false)}
      onDiscard={() => {
        setShowDiscard(false);
        onClose();
      }}
    />
  </>
);
}