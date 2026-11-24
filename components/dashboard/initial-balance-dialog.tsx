"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check, Loader2, Wallet } from "lucide-react";

import { getErrorMessage } from "@/lib/api/client";
import { updateCurrentUser } from "@/lib/api/users";
import { getToken, saveSession } from "@/lib/auth";

const PRESETS = ["10000", "25000", "50000", "100000"];

export interface InitialBalanceDialogProps {
  initialOpen?: boolean;
  onSuccess?: () => void;
  onClose?: () => void;
}

export function InitialBalanceDialog({
  initialOpen = false,
  onSuccess,
  onClose,
}: InitialBalanceDialogProps) {
  const [open, setOpen] = useState(initialOpen);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Sync internal open state with initialOpen prop when it changes
  useEffect(() => {
    setOpen(initialOpen);
  }, [initialOpen]);

  function cleanupUrl() {
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.has("onboarding")) {
        url.searchParams.delete("onboarding");
        window.history.replaceState(
          {},
          "",
          url.pathname + (url.search ? url.search : "")
        );
      }
    }
  }

  function handleDismiss() {
    if (loading) return;
    cleanupUrl();
    setOpen(false);
    onClose?.();
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        handleDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading]);

  if (!open) return null;

  function handleAmountChange(raw: string) {
    let v = raw.replace(/[^\d.]/g, "");
    const dot = v.indexOf(".");
    if (dot !== -1) {
      v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, "");
      const [i, d] = v.split(".");
      v = `${i}.${d.slice(0, 2)}`;
    }
    setAmount(v);
    setValidationError(null);
    setApiError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = amount.trim();

    if (!trimmed || isNaN(Number(trimmed)) || Number(trimmed) < 0) {
      setValidationError("Please enter a valid amount (0 or more) or click Skip.");
      return;
    }

    setLoading(true);
    setApiError(null);
    setValidationError(null);

    try {
      // Send only initial_balance in the format { "initial_balance": "52725" }
      const updatedUser = await updateCurrentUser({
        initial_balance: trimmed,
      });

      const token = getToken();
      if (token && updatedUser) {
        saveSession(token, updatedUser);
      }

      window.dispatchEvent(
        new CustomEvent("ecobudget:data-changed", { detail: { type: "user" } })
      );

      cleanupUrl();
      setOpen(false);
      onSuccess?.();
    } catch (err) {
      setApiError(
        getErrorMessage(
          err,
          "Failed to set initial balance. Please try again or skip."
        )
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/70 p-4 sm:p-space-md backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) {
          handleDismiss();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-dialog-title"
        className="my-auto flex w-full max-w-lg max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-surface-container-lowest shadow-2xl border border-outline-variant/20 animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center gap-4 px-6 pt-6 pb-2">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary-container text-primary">
            <Wallet className="h-6 w-6" />
          </div>
          <h2
            id="onboarding-dialog-title"
            className="text-xl font-bold tracking-tight text-on-surface"
          >
            Set your starting balance
          </h2>
        </div>

        {/* Content & Form */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-4 px-6 py-4">
            <p className="text-sm text-outline">
              Enter your current account balance to start tracking your cashflow,
              savings, and monthly budget accurately. You can change this anytime
              later in Settings.
            </p>

            {/* Input field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="initial-balance-input"
                className="text-xs font-semibold uppercase tracking-wider text-outline"
              >
                Initial balance
              </label>
              <div className="relative flex items-center">
                <input
                  id="initial-balance-input"
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  placeholder="0"
                  autoFocus
                  disabled={loading}
                  className="h-12 w-full rounded-xl bg-surface-container-low pl-4 pr-16 font-metric-tabular text-xl font-bold text-on-surface outline-none transition-all placeholder:text-outline/40 focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20"
                />
                <span className="pointer-events-none absolute right-4 text-sm font-bold text-outline">
                  DZD
                </span>
              </div>

              {validationError && (
                <p className="text-xs font-medium text-error mt-1">
                  {validationError}
                </p>
              )}
            </div>

            {/* Quick presets */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-outline">Quick suggestions:</span>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => {
                  const selected = amount === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      disabled={loading}
                      onClick={() => handleAmountChange(p)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                        selected
                          ? "bg-primary text-on-primary shadow-sm"
                          : "bg-surface-container-low text-on-surface hover:bg-surface-container-high"
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                      <span>{Number(p).toLocaleString()} DZD</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* API Error Banner */}
            {apiError && (
              <div
                className="flex items-center gap-2 rounded-xl bg-error-container/40 px-4 py-3 text-error"
                role="alert"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium">{apiError}</span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="mt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 bg-surface-container-low px-6 py-4">
            <button
              type="button"
              onClick={handleDismiss}
              disabled={loading}
              className="w-full sm:w-auto rounded-xl bg-surface-container-lowest px-5 py-2.5 text-sm font-semibold text-on-surface shadow-sm transition-colors hover:bg-surface-container-high disabled:opacity-50 text-center"
            >
              Skip for now
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-on-primary shadow-md transition-all hover:bg-primary-container active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save balance</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
