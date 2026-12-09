"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ArrowDown, ArrowUp, History as HistoryIcon, Loader2, X } from "lucide-react";

import { AnimatedModal } from "@/components/motion/primitives";
import { useLanguage } from "@/context/language-context";
import { getErrorMessage } from "@/lib/api/client";
import { getGoalHistory } from "@/lib/api/goals";
import { formatAmount, formatDateTime } from "@/lib/format";
import type { Goal, GoalHistoryEntry } from "@/types/finance";

type HistoryModalProps = {
  goal: Goal | null; // the modal is open when a goal is given
  onClose: () => void;
};

export function HistoryModal({ goal, onClose }: HistoryModalProps) {
  const { locale, dict } = useLanguage();
  const [entries, setEntries] = useState<GoalHistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cachedGoal, setCachedGoal] = useState<Goal | null>(goal);

  if (goal && goal !== cachedGoal) {
    setCachedGoal(goal);
  }

  const activeGoal = goal ?? cachedGoal;

  useEffect(() => {
    if (!goal) return;
    let cancelled = false;
    setEntries(null);
    setError(null);
    setLoading(true);

    getGoalHistory(goal.id)
      .then((data) => {
        if (!cancelled) setEntries(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, dict.goals.historyLoadError));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [goal, dict.goals.historyLoadError]);

  useEffect(() => {
    if (!goal) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goal, onClose]);

  return (
    <AnimatedModal
      open={!!goal}
      onBackdropClick={onClose}
      panelClassName="my-auto flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-2xl"
    >
        <div className="flex items-center justify-between px-4 sm:px-space-lg pb-space-md pt-4 sm:pt-space-lg">
          <div className="flex items-center gap-space-sm min-w-0 pe-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
              <HistoryIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-headline-md text-xl sm:text-headline-md font-bold tracking-tight text-on-surface truncate">
                {dict.goals.historyTitle}
              </h2>
              <p className="font-body-sm text-xs sm:text-body-sm text-outline truncate">
                {activeGoal?.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={dict.common.closeDialog}
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-space-lg pb-4 sm:pb-space-lg">
          {loading && (
            <div className="flex items-center justify-center py-12 text-outline">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-error-container/40 px-space-md py-space-sm text-error">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="font-body-sm text-body-sm font-medium">{error}</span>
            </div>
          )}

          {entries && entries.length === 0 && (
            <p className="py-12 text-center font-body-md text-body-md text-on-surface-variant">
              {dict.goals.historyEmpty}
            </p>
          )}

          {entries && entries.length > 0 && (
            <ul className="divide-y divide-surface-container-high">
              {entries.map((h) => {
                const deposit = h.type === "deposit";
                const when = formatDateTime(h.created_at, locale);
                return (
                  <li key={h.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-space-md py-3">
                    <div className="flex min-w-0 items-center gap-space-sm">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          deposit
                            ? "bg-secondary-container text-primary"
                            : "bg-error-container text-error"
                        }`}
                      >
                        {deposit ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-label-lg text-label-lg font-semibold text-on-surface">
                          {deposit ? dict.goals.deposit : dict.goals.withdrawal}
                        </p>
                        <p className="truncate font-body-sm text-body-sm text-outline">
                          {h.note ? `${h.note} • ` : ""}
                          {when.day}
                          {when.time ? `, ${when.time}` : ""}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`w-fit whitespace-nowrap font-metric-tabular text-body-md font-bold tabular-nums ${
                        deposit ? "text-primary" : "text-error"
                      }`}
                    >
                      <span dir="ltr">
                        {deposit ? "+" : "-"}
                        {formatAmount(h.amount)}
                      </span>{" "}
                      {dict.common.currency}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
    </AnimatedModal>
  );
}
