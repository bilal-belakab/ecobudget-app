"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Loader2,
  Plus,
  Save,
  X,
} from "lucide-react";

import { AnimatedModal, SPRING_SNAPPY } from "@/components/motion/primitives";
import { CategoryIcon } from "@/components/transactions/category-icon";
import { DiscardChangesDialog } from "@/components/ui/discard-changes-dialog";
import { useLanguage } from "@/context/language-context";
import { getErrorMessage } from "@/lib/api/client";
import { createTransaction, updateTransaction } from "@/lib/api/transactions";
import { formatAmount } from "@/lib/format";
import type { Category, Transaction, TransactionType } from "@/types/finance";

const QUICK_AMOUNTS = [500, 1000, 2500, 5000];

type Errors = {
  amount?: string;
  name?: string;
  category?: string;
};

type TransactionModalProps = {
  open: boolean;
  categories: Category[];
  /** null = create mode, a transaction = edit mode */
  transaction: Transaction | null;
  onClose: () => void;
  onSaved: () => void;
};

const labelClass =
  "font-label-md text-label-md uppercase tracking-wider text-outline";
const fieldClass =
  "h-11 w-full rounded-lg bg-surface-container-low px-space-md font-body-md text-body-md text-on-surface shadow-sm outline-none transition-all placeholder:text-outline/70 focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20";

export function TransactionModal({
  open,
  categories,
  transaction,
  onClose,
  onSaved,
}: TransactionModalProps) {
  const { dict, categoryLabel } = useLanguage();
  const isEdit = transaction !== null;

  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showDiscard, setShowDiscard] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (transaction) {
      setType(transaction.type);
      setAmount(String(Number(transaction.amount)));
      setName(transaction.name ?? transaction.description ?? "");
      setDescription(transaction.name ? (transaction.description ?? "") : "");
      setCategoryId(transaction.category?.id ?? "");
    } else {
      setType("expense");
      setAmount("");
      setName("");
      setDescription("");
      setCategoryId("");
    }
    setErrors({});
    setApiError(null);
    setSaving(false);
    setShowDiscard(false);
  }, [open, transaction]);

  const isDirty = useMemo(() => {
    if (transaction) {
      const initialAmount = String(Number(transaction.amount));
      const initialName = transaction.name ?? transaction.description ?? "";
      const initialDesc = transaction.name ? (transaction.description ?? "") : "";
      return (
        type !== transaction.type ||
        amount !== initialAmount ||
        name !== initialName ||
        description !== initialDesc ||
        categoryId !== (transaction.category?.id ?? "")
      );
    }
    return (
      amount.trim() !== "" ||
      name.trim() !== "" ||
      description.trim() !== "" ||
      categoryId !== "" ||
      type !== "expense"
    );
  }, [transaction, type, amount, name, description, categoryId]);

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

  const typeCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  function changeType(next: TransactionType) {
    setType(next);
    const stillValid = categories.some((c) => c.id === categoryId && c.type === next);
    if (!stillValid) setCategoryId("");
  }

  function handleAmountChange(raw: string) {
    let v = raw.replace(/[^\d.]/g, "");
    const firstDot = v.indexOf(".");
    if (firstDot !== -1) {
      v = v.slice(0, firstDot + 1) + v.slice(firstDot + 1).replace(/\./g, "");
      const [i, d] = v.split(".");
      v = `${i}.${d.slice(0, 2)}`;
    }
    setAmount(v);
    if (errors.amount) setErrors((e) => ({ ...e, amount: undefined }));
  }

  function validate(): Errors {
    const next: Errors = {};
    const n = Number(amount);
    if (!amount || Number.isNaN(n) || n <= 0) {
      next.amount = dict.transactions.amountError;
    }
    if (!name.trim()) next.name = dict.transactions.nameError;
    if (!categoryId) next.category = dict.transactions.categoryError;
    return next;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    setApiError(null);
    try {
      const payload = {
        type,
        amount: Number(amount),
        name: name.trim(),
        description: description.trim() || undefined,
        payment_method: "cash",
        category_id: categoryId,
      };
      if (transaction) {
        await updateTransaction(transaction.id, payload);
      } else {
        await createTransaction(payload);
      }
      window.dispatchEvent(new CustomEvent("ecobudget:data-changed", { detail: { type: "transaction" } }));
      onSaved();
      onClose();
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const amountError = !!errors.amount;
  const selectedCategory = typeCategories.find((c) => c.id === categoryId);

  return (
    <>
      <AnimatedModal
        open={open}
        onBackdropClick={() => !saving && requestClose()}
        panelClassName="my-auto flex w-full max-w-[540px] max-h-[90vh] flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-2xl"
      >
          {/* Header */}
          <div className="flex items-start justify-between px-4 sm:px-space-lg pb-space-sm pt-4 sm:pt-space-lg">
            <div className="flex flex-col gap-0.5">
              <h2 className="font-headline-md text-xl sm:text-headline-md tracking-tight text-on-surface">
                {isEdit ? dict.transactions.modalEditTitle : dict.transactions.modalAddTitle}
              </h2>
              <p className="font-body-sm text-xs sm:text-body-sm text-outline">
                {isEdit
                  ? dict.transactions.modalEditSubtitle
                  : dict.transactions.modalAddSubtitle}
              </p>
            </div>
            <button
              type="button"
              aria-label={dict.common.closeDialog}
              onClick={requestClose}
              disabled={saving}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-space-md p-4 sm:p-space-lg overflow-y-auto">
          {/* Expense / Income toggle */}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-surface-container p-1">
            <button
              type="button"
              onClick={() => changeType("expense")}
              className={`relative flex items-center justify-center gap-space-xs rounded-md px-space-md py-2 font-label-lg text-label-lg transition-colors ${
                type === "expense"
                  ? "text-error"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {type === "expense" && (
                <motion.span
                  layoutId="tx-type-toggle"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-md bg-surface-container-lowest shadow-sm"
                />
              )}
              <ArrowDown className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{dict.common.expense}</span>
            </button>
            <button
              type="button"
              onClick={() => changeType("income")}
              className={`relative flex items-center justify-center gap-space-xs rounded-md px-space-md py-2 font-label-lg text-label-lg transition-colors ${
                type === "income"
                  ? "text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {type === "income" && (
                <motion.span
                  layoutId="tx-type-toggle"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-md bg-surface-container-lowest shadow-sm"
                />
              )}
              <ArrowUp className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{dict.common.income}</span>
            </button>
          </div>

          {/* Amount */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="transaction-amount" className={labelClass}>
              {dict.transactions.amountLabel}
            </label>
            <div
              className={`relative flex items-center rounded-xl px-space-md py-space-sm shadow-inner transition-all ${
                amountError
                  ? "bg-error-container/20 ring-2 ring-error"
                  : "bg-surface-container-low focus-within:ring-2 focus-within:ring-primary/30"
              }`}
            >
              <input
                id="transaction-amount"
                type="text"
                inputMode="decimal"
                autoFocus
                placeholder="0.00"
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                className={`w-full bg-transparent text-start font-metric-tabular text-2xl sm:text-headline-display tabular-nums tracking-tight outline-none ${
                  amountError
                    ? "text-error caret-error placeholder:text-error/40"
                    : "text-on-surface placeholder:text-outline/40"
                }`}
              />
              <span
                className={`ps-space-sm pe-1 font-headline-sm text-headline-sm font-bold tracking-tight ${
                  amountError ? "text-error" : "text-outline"
                }`}
              >
                {dict.common.currency}
              </span>
            </div>

            {errors.amount && (
              <div className="flex items-center gap-1.5 px-1 text-error">
                <AlertCircle className="h-4 w-4" />
                <span className="font-body-sm text-body-sm font-medium">{errors.amount}</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
              {QUICK_AMOUNTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleAmountChange(String(q))}
                  className="whitespace-nowrap rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm tracking-normal text-on-surface-variant transition-colors hover:bg-surface-container-high"
                >
                  {formatAmount(q)} {dict.common.currency}
                </button>
              ))}
            </div>
          </div>

          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="transaction-name" className={labelClass}>
                {dict.transactions.nameLabel}
              </label>
              <span className="font-label-sm text-label-sm text-outline">{name.length}/80</span>
            </div>
            <input
              id="transaction-name"
              type="text"
              maxLength={80}
              placeholder={dict.transactions.namePlaceholder}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((er) => ({ ...er, name: undefined }));
              }}
              className={`${fieldClass} ${errors.name ? "ring-2 ring-error" : ""}`}
            />
            {errors.name && (
              <div className="flex items-center gap-1.5 px-1 text-error">
                <AlertCircle className="h-4 w-4" />
                <span className="font-body-sm text-body-sm font-medium">{errors.name}</span>
              </div>
            )}
          </div>

          {/* Category */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="transaction-category" className={labelClass}>
              {dict.transactions.categoryLabel}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute start-space-md top-1/2 -translate-y-1/2">
                {selectedCategory ? (
                  <CategoryIcon name={selectedCategory.icon} className="h-5 w-5" />
                ) : null}
              </span>
              <select
                id="transaction-category"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  if (errors.category) setErrors((er) => ({ ...er, category: undefined }));
                }}
                style={selectedCategory ? { color: selectedCategory.color } : undefined}
                className={`${fieldClass} appearance-none pe-10 font-label-lg text-label-lg ${
                  selectedCategory ? "ps-11" : ""
                } ${errors.category ? "ring-2 ring-error" : ""}`}
              >
                <option value="" disabled>
                  {dict.common.selectCategory}
                </option>
                {typeCategories.map((c) => (
                  <option key={c.id} value={c.id} className="text-on-surface">
                    {categoryLabel(c.name, c.is_default)}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute end-space-md top-1/2 h-5 w-5 -translate-y-1/2 text-outline" />
            </div>
            {errors.category && (
              <div className="flex items-center gap-1.5 px-1 text-error">
                <AlertCircle className="h-4 w-4" />
                <span className="font-body-sm text-body-sm font-medium">{errors.category}</span>
              </div>
            )}
          </div>

          {/* Description (optional) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="transaction-description" className={labelClass}>
                {dict.transactions.descriptionLabel}
              </label>
              <span className="font-label-sm text-label-sm text-outline">
                {dict.common.optional} • {description.length}/200
              </span>
            </div>
            <textarea
              id="transaction-description"
              rows={2}
              maxLength={200}
              placeholder={dict.transactions.descriptionPlaceholder}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-none rounded-lg bg-surface-container-low px-space-md py-2.5 font-body-md text-body-md text-on-surface shadow-sm outline-none transition-all placeholder:text-outline/70 focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {apiError && (
            <div className="flex items-center gap-2 rounded-lg bg-error-container/40 px-space-md py-space-sm text-error">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="font-body-sm text-body-sm font-medium">{apiError}</span>
            </div>
          )}

          {/* Footer */}
          <div className="mt-space-xs flex items-center justify-end gap-space-sm pt-space-sm">
            <button
              type="button"
              onClick={requestClose}
              disabled={saving}
              className="rounded-lg bg-surface-container px-space-md py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-50"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-space-xs rounded-lg bg-primary px-space-lg py-2.5 font-label-lg text-label-lg text-on-primary shadow-md transition-all hover:bg-primary-container active:scale-[0.98] disabled:cursor-wait disabled:opacity-80"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isEdit ? (
                <Save className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>
                {isEdit ? dict.common.saveChanges : dict.transactions.saveTransaction}
              </span>
            </button>
          </div>
        </form>
      </AnimatedModal>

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
