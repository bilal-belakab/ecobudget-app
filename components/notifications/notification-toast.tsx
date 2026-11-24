"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ExternalLink, ShieldAlert, X } from "lucide-react";

import { CategoryIcon } from "@/components/transactions/category-icon";
import {
  alertMessage,
  type BudgetNotification,
} from "@/context/notification-context";

interface Toast {
  notification: BudgetNotification;
  visible: boolean;
}

export function NotificationToast() {
  const [toast, setToast] = useState<Toast | null>(null);
  const router = useRouter();

  useEffect(() => {
    const handler = (e: Event) => {
      const n = (e as CustomEvent<BudgetNotification>).detail;
      setToast({ notification: n, visible: true });
    };

    window.addEventListener("ecobudget:budget-alert", handler);
    return () => window.removeEventListener("ecobudget:budget-alert", handler);
  }, []);

  // Auto-dismiss after 5 seconds
  useEffect(() => {
    if (!toast?.visible) return;
    const timer = setTimeout(() => {
      setToast((prev) => (prev ? { ...prev, visible: false } : null));
    }, 5000);
    return () => clearTimeout(timer);
  }, [toast?.visible, toast?.notification.id]);

  // Remove from DOM after fade-out
  useEffect(() => {
    if (toast && !toast.visible) {
      const timer = setTimeout(() => setToast(null), 300);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (!toast) return null;

  const n = toast.notification;
  const isExceeded = n.level === "exceeded";

  return (
    <div
      className={`fixed bottom-4 left-4 right-4 z-[100] sm:left-auto sm:bottom-6 sm:right-6 sm:w-[360px] max-w-[360px] mx-auto sm:mx-0 overflow-hidden rounded-xl border shadow-2xl transition-all duration-300 ${
        toast.visible
          ? "translate-y-0 opacity-100"
          : "translate-y-4 opacity-0"
      } ${
        isExceeded
          ? "border-error/30 bg-error-container/90 dark:border-error/20 dark:bg-error-container/80"
          : "border-amber-200 bg-amber-100/90 dark:border-amber-200 dark:bg-amber-100"
      } backdrop-blur-lg`}
    >
      <div className="flex gap-3 p-4">
        {/* Icon */}
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
            isExceeded ? "bg-error/20" : "bg-amber-500/20"
          }`}
        >
          {isExceeded ? (
            <ShieldAlert className="h-5 w-5 text-error" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-700" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`font-label-lg text-[13px] font-bold ${
                isExceeded ? "text-on-error-container" : "text-amber-800"
              }`}
            >
              {isExceeded ? "Budget Exceeded!" : "Budget Warning"}
            </span>
          </div>
          <p
            className={`mt-0.5 font-body-sm text-[12px] ${
              isExceeded ? "text-on-error-container/80" : "text-amber-800/80"
            }`}
          >
            {alertMessage(n)}
          </p>
          <button
            type="button"
            onClick={() => {
              setToast((prev) => (prev ? { ...prev, visible: false } : null));
              router.push(
                `/transactions?category=${n.categoryId}&month=${n.month}`
              );
            }}
            className={`mt-2 flex items-center gap-1 rounded-md px-2.5 py-1 font-label-sm text-[11px] font-medium transition-colors ${
              isExceeded
                ? "bg-error/10 text-on-error-container hover:bg-error/20"
                : "bg-amber-500/10 text-amber-800 hover:bg-amber-500/20"
            }`}
          >
            <ExternalLink className="h-3 w-3" />
            View Transactions
          </button>
        </div>

        {/* Close */}
        <button
          type="button"
          onClick={() =>
            setToast((prev) => (prev ? { ...prev, visible: false } : null))
          }
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
            isExceeded
              ? "text-on-error-container/60 hover:text-on-error-container"
              : "text-amber-800/60 hover:text-amber-800"
          }`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
