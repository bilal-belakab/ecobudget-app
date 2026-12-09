"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  ExternalLink,
  ShieldAlert,
  X,
} from "lucide-react";

import { EASE_OUT, SPRING_SNAPPY } from "@/components/motion/primitives";
import { CategoryIcon } from "@/components/transactions/category-icon";
import { useLanguage } from "@/context/language-context";
import {
  alertMessage,
  useNotifications,
  type BudgetNotification,
} from "@/context/notification-context";
import { formatAmount } from "@/lib/format";

export function NotificationPopover() {
  const { locale, dict, t, categoryLabel } = useLanguage();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    dismiss,
  } = useNotifications();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);

  function handleViewTransactions(n: BudgetNotification) {
    markAsRead(n.id);
    setOpen(false);
    router.push(
      `/transactions?category=${n.categoryId}&month=${n.month}`
    );
  }

  return (
    <div ref={panelRef} className="relative">
      {/* Bell trigger */}
      <button
        type="button"
        title={dict.notifications.title}
        aria-label={dict.notifications.title}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
      >
        <Bell className="h-5 w-5" />
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              key="unread-badge"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={SPRING_SNAPPY}
              className="absolute -end-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-error px-1 font-label-sm text-[11px] font-bold leading-none text-on-error"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Dropdown panel */}
      <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -6 }}
          transition={{ duration: 0.16, ease: EASE_OUT }}
          className="fixed start-4 end-4 top-16 z-50 origin-top-right rtl:origin-top-left overflow-hidden rounded-xl border border-outline-variant/30 bg-surface-container-lowest shadow-2xl dark:border-white/10 sm:absolute sm:inset-auto sm:end-0 sm:top-12 sm:w-[380px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-outline-variant/20 px-4 py-3 dark:border-white/10">
            <div className="flex items-center gap-2">
              <h3 className="font-headline-sm text-[15px] font-bold text-on-surface">
                {dict.notifications.title}
              </h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-error/10 px-2 py-0.5 font-label-sm text-[11px] font-bold text-error">
                  {t(dict.notifications.newBadge, { count: unreadCount })}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="flex items-center gap-1 rounded-md px-2 py-1 font-label-sm text-label-sm text-primary transition-colors hover:bg-primary/10"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {dict.notifications.markAllRead}
              </button>
            )}
          </div>

          {/* Body */}
          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Bell className="h-6 w-6 text-primary" />
                </div>
                <p className="font-label-lg text-label-lg font-semibold text-on-surface">
                  {dict.notifications.allClearTitle}
                </p>
                <p className="max-w-[240px] font-body-sm text-body-sm text-outline">
                  {dict.notifications.allClearBody}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-outline-variant/15 dark:divide-white/5">
                <AnimatePresence initial={false}>
                {notifications.map((n) => (
                  <motion.li
                    layout
                    key={n.id}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, x: 20, height: 0 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className={`group relative overflow-hidden px-4 py-3 transition-colors ${
                      n.read
                        ? "bg-transparent"
                        : "bg-primary/[0.04] dark:bg-primary/[0.06]"
                    }`}
                  >
                    <div className="flex gap-3">
                      {/* Category icon */}
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${n.categoryColor}20` }}
                      >
                        <CategoryIcon
                          name={n.categoryIcon}
                          className="h-4.5 w-4.5"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        {/* Badge + category name */}
                        <div className="flex items-center gap-2">
                          <span className="truncate font-label-lg text-[13px] font-semibold text-on-surface">
                            {categoryLabel(n.categoryName, n.categoryIsDefault)}
                          </span>
                          {n.level === "exceeded" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-error/10 px-2 py-0.5 font-label-sm text-[11px] font-bold text-error">
                              <ShieldAlert className="h-3 w-3" />
                              {dict.notifications.exceededBadge}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-label-sm text-[11px] font-bold text-amber-800">
                              <AlertTriangle className="h-3 w-3" />
                              {n.percentage}%
                            </span>
                          )}
                          {!n.read && (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                          )}
                        </div>

                        {/* Spend summary */}
                        <p className="mt-0.5 font-body-sm text-[12px] text-outline">
                          {alertMessage(n, locale)}
                        </p>

                        {/* Progress mini-bar */}
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-outline-variant/20">
                          <div
                            className={`h-full rounded-full transition-all ${
                              n.level === "exceeded" ? "bg-error" : "bg-amber-500"
                            }`}
                            style={{
                              width: `${Math.min(n.percentage, 100)}%`,
                            }}
                          />
                        </div>

                        {/* Spend / Limit text */}
                        <div className="mt-1 flex items-center justify-between">
                          <span className="font-metric-tabular text-[11px] tabular-nums text-outline">
                            {formatAmount(n.spent)} / {formatAmount(n.limit)} {dict.common.currency}
                          </span>
                        </div>

                        {/* Actions */}
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewTransactions(n)}
                            className="flex items-center gap-1 rounded-md bg-surface-container px-2.5 py-1 font-label-sm text-[11px] font-medium text-on-surface transition-colors hover:bg-surface-container-high"
                          >
                            <ExternalLink className="h-3 w-3" />
                            {dict.notifications.viewTransactions}
                          </button>
                          <button
                            type="button"
                            onClick={() => dismiss(n.id)}
                            className="flex items-center gap-1 rounded-md px-2 py-1 font-label-sm text-[11px] text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
                          >
                            {dict.common.dismiss}
                          </button>
                        </div>
                      </div>

                      {/* Close / dismiss */}
                      <button
                        type="button"
                        aria-label={dict.common.dismiss}
                        onClick={() => dismiss(n.id)}
                        className="absolute end-3 top-3 hidden h-6 w-6 items-center justify-center rounded-md text-outline transition-colors hover:bg-surface-container hover:text-on-surface group-hover:flex"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.li>
                ))}
                </AnimatePresence>
              </ul>
            )}
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
