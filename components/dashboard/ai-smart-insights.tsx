"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Loader2,
  PiggyBank,
  Sparkles,
} from "lucide-react";

import { EASE_OUT } from "@/components/motion/primitives";
import { useLanguage } from "@/context/language-context";
import { getBudgets } from "@/lib/api/budgets";
import { getErrorMessage } from "@/lib/api/client";
import { getAiInsights } from "@/lib/api/insights";
import { getTransactionSummary } from "@/lib/api/transactions";
import { currentMonth, monthLabel } from "@/lib/format";
import type { Locale } from "@/lib/i18n/types";
import type {
  AiInsight,
  DashboardSummary,
  Goal,
  InsightType,
} from "@/types/finance";

interface AiSmartInsightsProps {
  month: string;
  summary: DashboardSummary | null;
  goals: Goal[];
  onSelectCurrentMonth?: () => void;
}

/**
 * Safely parses and renders messages containing <strong>...</strong> or **...** bold markers.
 */
function FormattedMessage({ text }: { text: string }) {
  const regex = /<strong>(.*?)<\/strong>|\*\*(.*?)\*\*/g;
  const parts: (string | React.ReactNode)[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }
    const boldText = match[1] || match[2];
    parts.push(
      <strong key={match.index} className="font-semibold text-on-surface">
        {boldText}
      </strong>
    );
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return <>{parts.length > 0 ? parts : text}</>;
}

export function AiSmartInsights({
  month,
  summary,
  goals,
  onSelectCurrentMonth,
}: AiSmartInsightsProps) {
  const { locale, dict, t } = useLanguage();
  const [insightsState, setInsightsState] = useState<{
    locale: Locale;
    items: AiInsight[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    locale: Locale;
    message: string;
  } | null>(null);

  const insights = insightsState?.locale === locale ? insightsState.items : null;
  const error = errorState?.locale === locale ? errorState.message : null;

  const activeMonth = currentMonth();
  const isCurrentMonth = month === activeMonth;

  const handleAnalyze = async () => {
    if (!isCurrentMonth) return;
    const requestLocale = locale;
    setLoading(true);
    setErrorState(null);

    try {
      const [budgetsRes, txSummaryRes] = await Promise.allSettled([
        getBudgets(month),
        getTransactionSummary(month),
      ]);

      const budgets =
        budgetsRes.status === "fulfilled" ? budgetsRes.value : [];
      const transactions =
        txSummaryRes.status === "fulfilled"
          ? txSummaryRes.value.transactions
          : (summary?.recent_transactions ?? []);

      const result = await getAiInsights({
        month,
        language: requestLocale,
        transactions,
        budgets,
        goals,
        summary: summary ?? undefined,
      });

      setInsightsState({ locale: requestLocale, items: result });
    } catch (err) {
      setErrorState({
        locale: requestLocale,
        message: getErrorMessage(err, dict.dashboard.insightsErrorFallback),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = (indexToDismiss: number) => {
    setInsightsState((prev) =>
      prev && prev.locale === locale
        ? {
            locale,
            items: prev.items.filter((_, idx) => idx !== indexToDismiss),
          }
        : null
    );
  };

  const renderBadge = (type: InsightType | string) => {
    switch (type) {
      case "unusual_spending":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-label-sm text-label-sm font-semibold text-[#D97706] dark:bg-amber-900/50 dark:text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{dict.dashboard.badgeUnusualSpending}</span>
          </span>
        );
      case "saving_tip":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary-container px-2.5 py-0.5 font-label-sm text-label-sm font-semibold text-on-secondary-container dark:bg-secondary-container/80 dark:text-secondary-fixed">
            <PiggyBank className="h-3.5 w-3.5" />
            <span>{dict.dashboard.badgeSavingTip}</span>
          </span>
        );
      case "budget_alert":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-error-container px-2.5 py-0.5 font-label-sm text-label-sm font-semibold text-on-error-container dark:bg-error-container/80 dark:text-error">
            <AlertCircle className="h-3.5 w-3.5" />
            <span>{dict.dashboard.badgeBudgetAlert}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-0.5 font-label-sm text-label-sm font-semibold text-on-surface-variant">
            <Sparkles className="h-3.5 w-3.5" />
            <span className="capitalize">{type.replace(/_/g, " ")}</span>
          </span>
        );
    }
  };

  const getCardStyle = (type: InsightType | string) => {
    switch (type) {
      case "unusual_spending":
        return "bg-[#FEF3C7]/40 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/30";
      case "saving_tip":
        return "bg-secondary-container/40 dark:bg-secondary-container/20 border border-secondary/15";
      case "budget_alert":
        return "bg-error-container/40 dark:bg-error-container/20 border border-error/15";
      default:
        return "bg-surface-container-low border border-surface-container-high";
    }
  };

  const getLinkDetails = (type: InsightType | string) => {
    switch (type) {
      case "unusual_spending":
        return {
          href: "/transactions",
          colorClass: "text-[#B45309] dark:text-amber-400",
        };
      case "saving_tip":
        return {
          href: "/goals",
          colorClass: "text-primary",
        };
      case "budget_alert":
        return {
          href: "/budgets",
          colorClass: "text-error",
        };
      default:
        return {
          href: "/dashboard",
          colorClass: "text-primary",
        };
    }
  };

  return (
    <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
      {/* Header */}
      <div className="mb-space-md flex flex-col justify-between gap-space-md sm:flex-row sm:items-center">
        <div className="flex items-center gap-space-sm">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary-container text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface">
              {dict.dashboard.insightsTitle}
            </h2>
            <p className="font-body-sm text-body-sm text-outline">
              {dict.dashboard.insightsSubtitle}
            </p>
          </div>
        </div>

        {isCurrentMonth ? (
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="flex h-10 items-center gap-space-xs self-start rounded-xl bg-primary px-space-md font-label-lg text-on-primary shadow-sm transition-all hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60 sm:self-center"
          >
            {loading ? (
              <Loader2 className="h-[18px] w-[18px] animate-spin" />
            ) : (
              <Sparkles className="h-[18px] w-[18px]" />
            )}
            <span>
              {loading ? dict.dashboard.analyzing : dict.dashboard.analyzeSpending}
            </span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 self-start rounded-xl bg-surface-container px-3 py-2 font-label-sm text-label-sm text-outline sm:self-center">
            <CalendarDays className="h-4 w-4" />
            <span>{dict.dashboard.activeMonthOnly}</span>
          </div>
        )}
      </div>

      {/* Content Area */}
      <AnimatePresence mode="wait">
      {!isCurrentMonth ? (
        <motion.div
          key="archive"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="flex flex-col items-center justify-center rounded-xl border border-surface-container-high bg-surface-container-low px-space-lg py-space-xl text-center"
        >
          <div className="mb-space-sm flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-high text-outline shadow-xs">
            <CalendarDays className="h-6 w-6" />
          </div>
          <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
            {dict.dashboard.currentMonthOnlyTitle}
          </h3>
          <p className="mb-space-md mt-space-xs max-w-md font-body-sm text-body-sm text-outline">
            {t(dict.dashboard.currentMonthOnlyBody, {
              month: monthLabel(activeMonth, locale),
            })}
          </p>
          {onSelectCurrentMonth && (
            <button
              type="button"
              onClick={onSelectCurrentMonth}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-secondary-container px-space-md font-label-md font-semibold text-on-secondary-container transition-colors hover:bg-secondary-container/80"
            >
              <span>
                {t(dict.dashboard.switchToMonth, {
                  month: monthLabel(activeMonth, locale),
                })}
              </span>
            </button>
          )}
        </motion.div>
      ) : loading ? (
        <motion.div
          key="loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="grid grid-cols-1 gap-gutter md:grid-cols-3"
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="flex h-44 animate-pulse flex-col justify-between gap-space-md rounded-xl border border-surface-container-high bg-surface-container-low p-space-md"
            >
              <div className="space-y-space-xs">
                <div className="h-5 w-28 rounded-full bg-surface-container-high" />
                <div className="mt-2 h-4 w-3/4 rounded bg-surface-container-high" />
                <div className="mt-2 h-3.5 w-full rounded bg-surface-container-high" />
                <div className="mt-1 h-3.5 w-4/5 rounded bg-surface-container-high" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <div className="h-4 w-12 rounded bg-surface-container-high" />
                <div className="h-4 w-20 rounded bg-surface-container-high" />
              </div>
            </div>
          ))}
        </motion.div>
      ) : error ? (
        <motion.div
          key="error"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="flex flex-col items-center justify-center rounded-xl border border-error/20 bg-error-container/20 px-space-lg py-space-xl text-center"
        >
          <div className="mb-space-sm flex h-12 w-12 items-center justify-center rounded-full bg-error-container text-error shadow-xs">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
            {dict.dashboard.insightsErrorTitle}
          </h3>
          <p className="mb-space-md mt-space-xs max-w-md font-body-sm text-body-sm text-outline">
            {error}
          </p>
          <div className="flex items-center gap-space-sm">
            <button
              type="button"
              onClick={handleAnalyze}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-primary px-space-md font-label-md font-semibold text-on-primary shadow-sm transition-all hover:bg-primary-container"
            >
              <Sparkles className="h-4 w-4" />
              <span>{dict.common.tryAgain}</span>
            </button>
            <button
              type="button"
              onClick={() => setErrorState(null)}
              className="h-9 rounded-xl bg-surface-container px-space-md font-label-md text-on-surface transition-colors hover:bg-surface-container-high"
            >
              {dict.common.dismiss}
            </button>
          </div>
        </motion.div>
      ) : !insights || insights.length === 0 ? (
        <motion.div
          key="empty"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="flex flex-col items-center justify-center rounded-xl border border-surface-container-high bg-surface-container-low px-space-lg py-space-xl text-center"
        >
          <div className="mb-space-sm flex h-12 w-12 items-center justify-center rounded-full bg-secondary-container text-primary shadow-xs">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
            {dict.dashboard.noInsightsTitle}
          </h3>
          <p className="mb-space-md mt-space-xs max-w-md font-body-sm text-body-sm text-outline">
            {dict.dashboard.noInsightsBody}
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="populated"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {insights.map((insight, idx) => {
              const cardClass = getCardStyle(insight.type);
              const { href, colorClass } = getLinkDetails(insight.type);

              return (
                <motion.div
                  layout
                  key={`${insight.type}-${insight.title}`}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.16 } }}
                  transition={{ duration: 0.25, delay: idx * 0.05, ease: EASE_OUT }}
                  className={`flex flex-col justify-between gap-space-sm rounded-xl p-space-md transition-shadow hover:shadow-xs ${cardClass}`}
                >
                  <div className="flex flex-col gap-space-xs">
                    <div className="flex items-center justify-between">
                      {renderBadge(insight.type)}
                    </div>
                    <h3 dir="auto" className="mt-space-xs font-headline-sm text-[15px] font-semibold text-on-surface">
                      {insight.title}
                    </h3>
                    <p dir="auto" className="font-body-sm text-on-surface-variant">
                      <FormattedMessage text={insight.message} />
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-space-sm pt-space-xs">
                    <button
                      type="button"
                      onClick={() => handleDismiss(idx)}
                      className="px-3 py-1.5 font-label-md text-label-md font-medium text-outline transition-colors hover:text-on-surface"
                    >
                      {dict.common.dismiss}
                    </button>
                    <Link
                      href={href}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 font-label-md text-label-md font-semibold hover:underline ${colorClass}`}
                    >
                      <span>{dict.dashboard.seeDetails}</span>
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
