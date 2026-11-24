"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

interface DiscardChangesDialogProps {
  open: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
}

export function DiscardChangesDialog({
  open,
  onKeepEditing,
  onDiscard,
}: DiscardChangesDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onKeepEditing();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onKeepEditing]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-150"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onKeepEditing();
        }
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="discard-title"
        aria-describedby="discard-desc"
        className="w-full max-w-[420px] max-h-[90vh] overflow-y-auto rounded-xl bg-surface-container-lowest p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 duration-150 border border-outline-variant/20 dark:border-white/10"
      >
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="discard-title" className="font-headline-sm text-lg sm:text-headline-sm font-bold text-on-surface">
              Discard unsaved changes?
            </h3>
            <p id="discard-desc" className="mt-1.5 font-body-sm text-xs sm:text-body-sm text-outline leading-relaxed">
              You have unsaved changes. If you leave now, your modifications will not be saved.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-3">
          <button
            type="button"
            onClick={onKeepEditing}
            className="w-full sm:w-auto text-center justify-center rounded-lg bg-surface-container px-4 py-2.5 font-label-lg text-label-lg font-medium text-on-surface transition-colors hover:bg-surface-container-high"
          >
            Keep editing
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="w-full sm:w-auto text-center justify-center rounded-lg bg-error px-4 py-2.5 font-label-lg text-label-lg font-semibold text-on-error shadow-sm transition-opacity hover:opacity-90 active:scale-95"
          >
            Discard changes
          </button>
        </div>
      </div>
    </div>
  );
}
