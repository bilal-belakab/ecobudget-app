"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus, Save, Target, X } from "lucide-react";

import { AnimatedModal } from "@/components/motion/primitives";
import { CategoryIcon } from "@/components/transactions/category-icon";
import { DiscardChangesDialog } from "@/components/ui/discard-changes-dialog";
import { useLanguage } from "@/context/language-context";
import { getErrorMessage } from "@/lib/api/client";
import { createGoal, updateGoal } from "@/lib/api/goals";
import { formatAmount } from "@/lib/format";
import type { Goal } from "@/types/finance";

const GOAL_ICONS = [
  "PiggyBank",
  "Plane",
  "Smartphone",
  "Laptop",
  "Car",
  "House",
  "ShieldCheck",
  "Gift",
  "Flag",
  "GraduationCap",
  "Dumbbell",
  "ShoppingCart",
  "Stethoscope",
  "Coffee",
  "Umbrella",
  "Heart",
];

const NAME_MAX = 40;
const DESC_MAX = 120;

type Errors = { name?: string; amount?: string };

type GoalModalProps = {
  open: boolean;
  /** null = create, a goal = edit */
  goal: Goal | null;
  onClose: () => void;
  onSaved: () => void;
};

const labelClass =
  "font-label-sm text-label-sm font-semibold uppercase tracking-wider text-on-surface";

export function GoalModal({ open, goal, onClose, onSaved }: GoalModalProps) {
  const { dict } = useLanguage();
  const isEdit = goal !== null;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [icon, setIcon] = useState("PiggyBank");
  const [errors, setErrors] = useState<Errors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showDiscard, setShowDiscard] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (goal) {
      setName(goal.name);
      setDescription(goal.description ?? "");
      setAmount(String(Number(goal.target_amount)));
      setIcon(goal.icon);
    } else {
      setName("");
      setDescription("");
      setAmount("");
      setIcon("PiggyBank");
    }
    setErrors({});
    setApiError(null);
    setSaving(false);
    setShowDiscard(false);
  }, [open, goal]);

  const isDirty = useMemo(() => {
    if (goal) {
      const initialAmount = String(Number(goal.target_amount));
      return (
        name !== goal.name ||
        description !== (goal.description ?? "") ||
        amount !== initialAmount ||
        icon !== goal.icon
      );
    }
    return (
      name.trim() !== "" ||
      description.trim() !== "" ||
      amount.trim() !== "" ||
      icon !== "PiggyBank"
    );
  }, [goal, name, description, amount, icon]);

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

  function handleAmountChange(raw: string) {
    let v = raw.replace(/[^\d.]/g, "");
    const dot = v.indexOf(".");
    if (dot !== -1) {
      v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, "");
      const [i, d] = v.split(".");
      v = `${i}.${d.slice(0, 2)}`;
    }
    setAmount(v);
    if (errors.amount) setErrors((e) => ({ ...e, amount: undefined }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const next: Errors = {};
    const n = Number(amount);
    if (!name.trim()) next.name = dict.goals.goalNameError;
    if (!amount || Number.isNaN(n) || n <= 0) next.amount = dict.goals.targetAmountError;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    setApiError(null);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        target_amount: n,
        icon,
      };
      if (goal) {
        await updateGoal(goal.id, payload);
      } else {
        await createGoal(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AnimatedModal
        open={open}
        onBackdropClick={() => !saving && requestClose()}
        panelClassName="my-auto flex w-full max-w-xl max-h-[90vh] flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-2xl"
      >
          <div className="flex items-start justify-between p-4 sm:p-space-lg pb-0">
            <div>
              <h2 className="font-headline-md text-xl sm:text-headline-md font-bold text-on-surface">
                {isEdit ? dict.goals.modalEditTitle : dict.goals.modalNewTitle}
              </h2>
              <p className="mt-0.5 font-body-sm text-xs sm:text-body-sm text-on-surface-variant">
                {dict.goals.modalSubtitle}
              </p>
            </div>
            <button
              type="button"
              aria-label={dict.common.closeDialog}
              onClick={requestClose}
              disabled={saving}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="flex max-h-[70vh] flex-col gap-space-lg overflow-y-auto p-4 sm:p-space-lg">
            {/* Live preview */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-surface-container-low p-space-md">
              <div className="flex min-w-0 items-center gap-space-md">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
                  <CategoryIcon name={icon} className="h-6 w-6" />
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">
                    {dict.goals.targetProjection}
                  </span>
                  <span className="truncate font-headline-sm text-headline-sm font-semibold text-on-surface">
                    {name.trim() || dict.goals.untitledGoal}
                  </span>
                </div>
              </div>
              <div className="sm:shrink-0 sm:ps-space-sm sm:text-end">
                <span className="block font-label-sm text-label-sm uppercase tracking-wider text-outline">
                  {dict.goals.amountLabel}
                </span>
                <div className="flex items-baseline sm:justify-end gap-1 font-metric-tabular text-xl sm:text-metric-tabular text-primary">
                  <span>{formatAmount(amount || 0)}</span>
                  <span className="font-label-sm text-label-sm font-bold text-on-surface-variant">
                    {dict.common.currency}
                  </span>
                </div>
              </div>
            </div>

            {/* Name */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="goal-name" className={labelClass}>
                  {dict.goals.goalNameLabel} <span className="text-error">*</span>
                </label>
                <span className="font-label-sm text-label-sm text-outline">
                  {name.length} / {NAME_MAX}
                </span>
              </div>
              <div className="relative">
                <input
                  id="goal-name"
                  type="text"
                  maxLength={NAME_MAX}
                  placeholder={dict.goals.goalNamePlaceholder}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((er) => ({ ...er, name: undefined }));
                  }}
                  className={`h-11 w-full rounded-lg bg-surface px-3.5 pe-10 font-body-md text-body-md text-on-surface outline-none transition-all focus:bg-surface-container-lowest ${
                    errors.name ? "bg-error-container/20 ring-2 ring-error" : "focus:ring-2 focus:ring-primary/20"
                  }`}
                />
                {name.trim() && !errors.name && (
                  <CheckCircle2 className="absolute end-3 top-3 h-5 w-5 text-primary" />
                )}
                {errors.name && <AlertCircle className="absolute end-3 top-3 h-5 w-5 text-error" />}
              </div>
              {errors.name && (
                <p className="flex items-center gap-1.5 font-label-sm text-label-sm font-medium text-error">
                  {errors.name}
                </p>
              )}
            </div>

            {/* Target amount */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="goal-amount" className={labelClass}>
                  {dict.goals.targetAmountLabel} <span className="text-error">*</span>
                </label>
                <span className="font-label-sm text-label-sm text-outline">
                  {dict.common.currencyFull}
                </span>
              </div>
              <div className="relative flex items-center">
                <input
                  id="goal-amount"
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className={`h-11 w-full rounded-lg bg-surface ps-3.5 pe-16 font-metric-tabular text-body-lg tabular-nums text-on-surface outline-none transition-all focus:bg-surface-container-lowest ${
                    errors.amount ? "bg-error-container/20 ring-2 ring-error" : "focus:ring-2 focus:ring-primary/20"
                  }`}
                />
                <div className="pointer-events-none absolute end-2.5 top-2 rounded bg-surface-container-high px-2.5 py-0.5 font-label-sm text-label-sm font-bold text-on-surface-variant">
                  {dict.common.currency}
                </div>
              </div>
              {errors.amount && (
                <p className="flex items-center gap-1.5 font-label-sm text-label-sm font-medium text-error">
                  <AlertCircle className="h-4 w-4" />
                  {errors.amount}
                </p>
              )}
            </div>

            {/* Description */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="goal-description" className={labelClass}>
                  {dict.goals.descriptionLabel}
                </label>
                <span className="font-label-sm text-label-sm text-outline">
                  {dict.common.optional} • {description.length}/{DESC_MAX}
                </span>
              </div>
              <input
                id="goal-description"
                type="text"
                maxLength={DESC_MAX}
                placeholder={dict.goals.descriptionPlaceholder}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-11 w-full rounded-lg bg-surface px-3.5 font-body-md text-body-md text-on-surface outline-none transition-all focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Icon picker */}
            <div className="flex flex-col gap-2">
              <span className={labelClass}>{dict.goals.selectIcon}</span>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {GOAL_ICONS.map((n) => {
                  const active = icon === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      title={n}
                      aria-pressed={active}
                      onClick={() => setIcon(n)}
                      className={`group relative flex h-12 w-full items-center justify-center rounded-xl transition-all ${
                        active
                          ? "bg-primary text-on-primary shadow-sm"
                          : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
                      }`}
                    >
                      <CategoryIcon
                        name={n}
                        className="h-5 w-5 transition-transform group-hover:scale-110"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {apiError && (
              <div className="flex items-center gap-2 rounded-lg bg-error-container/40 px-space-md py-space-sm text-error">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="font-body-sm text-body-sm font-medium">{apiError}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-space-md bg-surface-container-low p-space-lg pt-space-md">
            <div className="hidden items-center gap-space-xs font-label-sm text-label-sm text-outline sm:flex">
              <Target className="h-4 w-4 shrink-0" />
              <span>{dict.goals.moneyKeptInsideNote}</span>
            </div>
            <div className="ms-auto flex items-center justify-end gap-space-sm">
              <button
                type="button"
                onClick={requestClose}
                disabled={saving}
                className="rounded-lg bg-surface-container-lowest px-space-lg py-2.5 font-label-lg text-label-lg text-on-surface shadow-sm transition-colors hover:bg-surface-container disabled:opacity-50"
              >
                {dict.common.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-space-lg py-2.5 font-label-lg text-label-lg font-semibold text-on-primary shadow-sm transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-wait disabled:opacity-80"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isEdit ? (
                  <Save className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>{isEdit ? dict.common.saveChanges : dict.goals.createGoal}</span>
              </button>
            </div>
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
