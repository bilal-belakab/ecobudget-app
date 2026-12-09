"use client";

import { FormEvent, useEffect, useState } from "react";
import { AlertCircle, ArrowDown, Loader2, Plus, X } from "lucide-react";

import { AnimatedModal } from "@/components/motion/primitives";
import { CategoryIcon } from "@/components/transactions/category-icon";
import { DiscardChangesDialog } from "@/components/ui/discard-changes-dialog";
import { useLanguage } from "@/context/language-context";
import { getErrorMessage } from "@/lib/api/client";
import { depositToGoal, withdrawFromGoal } from "@/lib/api/goals";
import { formatAmount } from "@/lib/format";
import type { Goal } from "@/types/finance";

export type MoneyMode = "deposit" | "withdraw";

const PRESETS = [5000, 10000, 20000];
const NOTE_MAX = 100;

type MoneyModalProps = {
  open: boolean;
  mode: MoneyMode;
  goal: Goal | null;
  onClose: () => void;
  onSaved: () => void;
};

export function MoneyModal({ open, mode, goal, onClose, onSaved }: MoneyModalProps) {
  const { dict, t } = useLanguage();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showDiscard, setShowDiscard] = useState(false);
  const [cachedGoal, setCachedGoal] = useState<Goal | null>(goal);

  if (goal && goal !== cachedGoal) {
    setCachedGoal(goal);
  }

  const activeGoal = goal ?? cachedGoal;

  useEffect(() => {
    if (!open) return;
    setAmount("");
    setNote("");
    setError(null);
    setApiError(null);
    setSaving(false);
    setShowDiscard(false);
  }, [open, goal, mode]);

  const isDirty = amount.trim() !== "" || note.trim() !== "";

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

  const isOpen = open && !!goal;

  const isDeposit = mode === "deposit";
  const current = activeGoal ? Number(activeGoal.current_amount) : 0;
  const target = activeGoal ? Number(activeGoal.target_amount) : 0;
  const remaining = Math.max(0, target - current);
  const n = Number(amount) || 0;

  const exceedsSaved = !isDeposit && n > current;

  const after = isDeposit ? Math.min(target, current + n) : Math.max(0, current - n);
  const basePct = target > 0 ? (Math.min(current, after) / target) * 100 : 0;
  const deltaPct = target > 0 ? (Math.abs(after - current) / target) * 100 : 0;
  const afterPct = target > 0 ? (after / target) * 100 : 0;

  function handleAmountChange(raw: string) {
    let v = raw.replace(/[^\d.]/g, "");
    const dot = v.indexOf(".");
    if (dot !== -1) {
      v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, "");
      const [i, d] = v.split(".");
      v = `${i}.${d.slice(0, 2)}`;
    }
    setAmount(v);
    setError(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!goal) return;

    if (!amount || Number.isNaN(n) || n <= 0) {
      setError(dict.goals.amountPositiveError);
      return;
    }
    if (exceedsSaved) {
      setError(
        t(dict.goals.withdrawExceedsError, {
          amount: formatAmount(current),
          currency: dict.common.currency,
        })
      );
      return;
    }

    setSaving(true);
    setApiError(null);
    try {
      const payload = { amount: n, note: note.trim() || undefined };
      if (isDeposit) {
        await depositToGoal(goal.id, payload);
      } else {
        await withdrawFromGoal(goal.id, payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const hasError = !!error || exceedsSaved;
  const errorText =
    error ??
    (exceedsSaved
      ? t(dict.goals.withdrawExceedsError, {
          amount: formatAmount(current),
          currency: dict.common.currency,
        })
      : null);

  return (
    <>
      <AnimatedModal
        open={isOpen}
        onBackdropClick={() => !saving && requestClose()}
        panelClassName="my-auto flex w-full max-w-xl max-h-[90vh] flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-2xl"
      >
          {/* Header */}
          <div className="flex items-center justify-between px-4 sm:px-space-lg pb-space-md pt-4 sm:pt-space-lg">
            <div className="flex items-center gap-space-sm min-w-0 pe-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
                {isDeposit ? <Plus className="h-5 w-5" /> : <ArrowDown className="h-5 w-5" />}
              </div>
              <h2 className="font-headline-md text-xl sm:text-headline-md font-bold tracking-tight text-on-surface truncate">
                {t(
                  isDeposit ? dict.goals.moneyAddTitle : dict.goals.moneyWithdrawTitle,
                  { name: activeGoal?.name ?? "" }
                )}
              </h2>
            </div>
            <button
              type="button"
              aria-label={dict.common.closeDialog}
              onClick={requestClose}
              disabled={saving}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="flex max-h-[70vh] flex-col gap-space-lg overflow-y-auto px-4 sm:px-space-lg py-space-sm">
            {/* Goal overview + live projection */}
            <div className="flex flex-col gap-space-sm rounded-xl bg-surface-container-low p-space-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-space-sm">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-lowest text-primary shadow-sm">
                    <CategoryIcon name={activeGoal?.icon ?? "PiggyBank"} className="h-5 w-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-lg text-label-lg font-bold text-on-surface">
                      {activeGoal?.name}
                    </span>
                    <span className="font-label-sm text-label-sm text-outline">
                      {dict.goals.targetPrefix} {formatAmount(target)} {dict.common.currency}
                    </span>
                  </div>
                </div>
                <div className="text-end">
                  <div className="flex items-baseline justify-end gap-1">
                    <span className="font-metric-tabular text-body-lg font-bold tabular-nums text-on-surface">
                      {formatAmount(after)}
                    </span>
                    <span className="font-label-sm text-label-sm text-outline">
                      / {formatAmount(target)} {dict.common.currency}
                    </span>
                  </div>
                  <span className="font-label-sm text-label-sm font-medium text-secondary">
                    {t(dict.goals.remainingPrefix, {
                      amount: formatAmount(Math.max(0, target - after)),
                      currency: dict.common.currency,
                    })}
                  </span>
                </div>
              </div>

              <div className="mt-1 w-full">
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-container">
                  <div
                    className="h-full rounded-s-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.min(100, basePct)}%` }}
                  />
                  <div
                    className={`h-full transition-all duration-300 ${
                      isDeposit ? "bg-primary-fixed-dim opacity-90" : "bg-error/70"
                    }`}
                    style={{ width: `${Math.min(100 - Math.min(100, basePct), deltaPct)}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between font-label-sm text-label-sm">
                  <div className="flex items-center gap-1.5 text-on-surface-variant">
                    <span className="h-2 w-2 rounded-full bg-primary" />
                    <span>
                      {t(dict.goals.currentPct, {
                        pct: target > 0 ? ((current / target) * 100).toFixed(1) : "0.0",
                      })}
                    </span>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 font-semibold ${
                      isDeposit ? "text-primary" : "text-error"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isDeposit ? "bg-primary-fixed-dim" : "bg-error/70"
                      }`}
                    />
                    <span>
                      {t(dict.goals.afterPct, { pct: afterPct.toFixed(1) })} (
                      <span dir="ltr">
                        {isDeposit ? "+" : "-"}
                        {formatAmount(Math.abs(after - current))} {dict.common.currency}
                      </span>
                      )
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Amount */}
            <div className="flex flex-col gap-space-xs">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="goal-money-amount"
                  className="font-label-lg text-label-lg font-semibold text-on-surface"
                >
                  {isDeposit ? dict.goals.depositAmountLabel : dict.goals.withdrawalAmountLabel}
                </label>
                <span className="font-label-sm text-label-sm text-outline">
                  {isDeposit ? (
                    <>
                      {dict.goals.remainingToTarget}{" "}
                      <strong className="text-on-surface">
                        {formatAmount(remaining)} {dict.common.currency}
                      </strong>
                    </>
                  ) : (
                    <>
                      {dict.goals.savedInGoal}{" "}
                      <strong className="text-on-surface">
                        {formatAmount(current)} {dict.common.currency}
                      </strong>
                    </>
                  )}
                </span>
              </div>

              <div
                className={`relative flex items-center rounded-lg bg-surface-container-lowest shadow-sm transition-all ${
                  hasError
                    ? "bg-error-container/10 ring-2 ring-error"
                    : "ring-1 ring-outline-variant focus-within:ring-2 focus-within:ring-primary"
                }`}
              >
                <input
                  id="goal-money-amount"
                  type="text"
                  inputMode="decimal"
                  autoFocus
                  placeholder="0"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className={`w-full bg-transparent px-space-md py-3 font-metric-tabular text-headline-sm tabular-nums outline-none placeholder:text-outline ${
                    hasError ? "text-error" : "text-on-surface"
                  }`}
                />
                <div className="pointer-events-none flex items-center gap-2 pe-space-md">
                  <span className="rounded bg-surface-container-high px-2.5 py-1 font-label-md text-label-md font-bold text-on-surface-variant">
                    {dict.common.currency}
                  </span>
                </div>
              </div>

              {errorText && (
                <div className="flex items-center gap-2 rounded-lg bg-error-container/30 px-space-md py-2 text-error">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span className="font-label-sm text-label-sm font-semibold">{errorText}</span>
                </div>
              )}

              <div className="mt-1 flex flex-wrap items-center gap-space-xs">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleAmountChange(String(p))}
                    className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm font-medium text-on-surface-variant transition-colors hover:bg-secondary-container hover:text-on-secondary-container"
                  >
                    {formatAmount(p)} {dict.common.currency}
                  </button>
                ))}
                {isDeposit ? (
                  remaining > 0 && (
                    <button
                      type="button"
                      onClick={() => handleAmountChange(String(remaining))}
                      className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm font-medium text-on-surface-variant transition-colors hover:bg-secondary-container hover:text-on-secondary-container"
                    >
                      {t(dict.goals.entireRemaining, {
                        amount: formatAmount(remaining),
                        currency: dict.common.currency,
                      })}
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAmountChange(String(current))}
                    className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-surface-variant transition-colors hover:bg-secondary-container hover:text-on-secondary-container"
                  >
                    {t(dict.goals.entireSaved, {
                      amount: formatAmount(current),
                      currency: dict.common.currency,
                    })}
                  </button>
                )}
              </div>

              <p className="mt-space-xs font-body-sm text-body-sm text-on-surface-variant">
                {isDeposit ? dict.goals.depositNote : dict.goals.withdrawNote}
              </p>
            </div>

            {/* Note */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="goal-money-note"
                  className="font-label-lg text-label-lg font-semibold text-on-surface"
                >
                  {dict.goals.noteLabel}
                </label>
                <span className="font-label-sm text-label-sm text-outline">
                  {dict.common.optional} • {note.length}/{NOTE_MAX}
                </span>
              </div>
              <input
                id="goal-money-note"
                type="text"
                maxLength={NOTE_MAX}
                placeholder={
                  isDeposit
                    ? dict.goals.noteDepositPlaceholder
                    : dict.goals.noteWithdrawPlaceholder
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="h-11 w-full rounded-lg bg-surface-container-low px-space-md font-body-md text-body-md text-on-surface outline-none transition-all placeholder:text-outline/70 focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {apiError && (
              <div className="flex items-center gap-2 rounded-lg bg-error-container/40 px-space-md py-space-sm text-error">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="font-body-sm text-body-sm font-medium">{apiError}</span>
              </div>
            )}
          </div>

          <div className="mt-space-sm flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-space-sm bg-surface-container-low px-4 sm:px-space-lg py-space-md">
            <button
              type="button"
              onClick={requestClose}
              disabled={saving}
              className="w-full sm:w-auto rounded-lg bg-surface-container-lowest px-space-lg py-2.5 font-label-lg text-label-lg font-semibold text-on-surface shadow-sm transition-colors hover:bg-surface-container-high disabled:opacity-50 text-center"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || exceedsSaved}
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-lg bg-primary px-space-xl py-2.5 font-label-lg text-label-lg font-bold text-on-primary shadow-md transition-all hover:bg-primary-container active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isDeposit ? (
                <Plus className="h-4 w-4" />
              ) : (
                <ArrowDown className="h-4 w-4" />
              )}
              <span>{isDeposit ? dict.goals.addMoney : dict.goals.withdrawFunds}</span>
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
