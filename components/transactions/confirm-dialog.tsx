"use client";

import { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" (red, default) or "primary" (green, for positive actions) */
  variant?: "danger" | "primary";
  loading?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  variant = "danger",
  loading,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !loading && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const danger = variant === "danger";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-space-md backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && !loading && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-[440px] max-h-[90vh] overflow-y-auto rounded-xl bg-surface-container-lowest p-5 sm:p-space-lg shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-start gap-space-md">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              danger ? "bg-error-container text-error" : "bg-secondary-container text-primary"
            }`}
          >
            {danger ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
          </div>
          <div>
            <h2 className="font-headline-md text-xl sm:text-headline-md tracking-tight text-on-surface">
              {title}
            </h2>
            <p className="mt-1 font-body-sm text-xs sm:text-body-sm text-outline">{message}</p>
          </div>
        </div>

        {error && (
          <p className="mt-space-md rounded-lg bg-error-container/40 px-space-md py-space-sm font-body-sm text-body-sm text-error">
            {error}
          </p>
        )}

        <div className="mt-space-lg flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-space-sm">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="w-full sm:w-auto text-center justify-center rounded-lg bg-surface-container px-space-md py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`w-full sm:w-auto flex items-center justify-center gap-space-xs rounded-lg px-space-lg py-2.5 font-label-lg text-label-lg shadow-md transition-all disabled:cursor-wait disabled:opacity-70 ${
              danger
                ? "bg-error text-on-error hover:opacity-90"
                : "bg-primary text-on-primary hover:bg-primary-container"
            }`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}