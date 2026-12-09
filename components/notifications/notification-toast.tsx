"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, ExternalLink, ShieldAlert, X } from "lucide-react";

import { EASE_OUT } from "@/components/motion/primitives";
import { useLanguage } from "@/context/language-context";
import {
  alertMessage,
  type BudgetNotification,
} from "@/context/notification-context";

export function NotificationToast() {
  const { locale, dict } = useLanguage();
  const [toast, setToast] = useState<BudgetNotification | null>(null);
  const router = useRouter();

  useEffect(() => {
    const handler = (e: Event) => {
      const n = (e as CustomEvent<BudgetNotification>).detail;
      setToast(n);
    };

    window.addEventListener("ecobudget:budget-alert", handler);
    return () => window.removeEventListener("ecobudget:budget-alert", handler);
  }, []);

  // Auto-dismiss after 5 seconds
  const toastId = toast?.id;
  useEffect(() => {
    if (!toastId) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [toastId]);

  const isExceeded = toast?.level === "exceeded";

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.97 }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
          className={`fixed bottom-4 start-4 end-4 z-[100] sm:start-auto sm:bottom-6 sm:end-6 sm:w-[360px] max-w-[360px] mx-auto sm:mx-0 overflow-hidden rounded-xl border shadow-2xl ${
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
                  {isExceeded
                    ? dict.notifications.budgetExceededTitle
                    : dict.notifications.budgetWarningTitle}
                </span>
              </div>
              <p
                className={`mt-0.5 font-body-sm text-[12px] ${
                  isExceeded ? "text-on-error-container/80" : "text-amber-800/80"
                }`}
              >
                {alertMessage(toast, locale)}
              </p>
              <button
                type="button"
                onClick={() => {
                  const current = toast;
                  setToast(null);
                  router.push(
                    `/transactions?category=${current.categoryId}&month=${current.month}`
                  );
                }}
                className={`mt-2 flex items-center gap-1 rounded-md px-2.5 py-1 font-label-sm text-[11px] font-medium transition-colors ${
                  isExceeded
                    ? "bg-error/10 text-on-error-container hover:bg-error/20"
                    : "bg-amber-500/10 text-amber-800 hover:bg-amber-500/20"
                }`}
              >
                <ExternalLink className="h-3 w-3" />
                {dict.notifications.viewTransactions}
              </button>
            </div>

            {/* Close */}
            <button
              type="button"
              aria-label={dict.common.close}
              onClick={() => setToast(null)}
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                isExceeded
                  ? "text-on-error-container/60 hover:text-on-error-container"
                  : "text-amber-800/60 hover:text-amber-800"
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
