"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  PiggyBank,
  Plus,
  RefreshCw,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";

import { CashflowChart } from "@/components/dashboard/cashflow-chart";
import { AiSmartInsights } from "@/components/dashboard/ai-smart-insights";
import { SpendingDonut, type DonutSlice } from "@/components/dashboard/spending-donut";
import { InitialBalanceDialog } from "@/components/dashboard/initial-balance-dialog";
import {
  AnimatedNumber,
  AnimatedProgressBar,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/primitives";
import { CategoryIcon } from "@/components/transactions/category-icon";
import { TransactionModal } from "@/components/transactions/transaction-modal";
import { useLanguage } from "@/context/language-context";
import { getCategories } from "@/lib/api/categories";
import { getErrorMessage } from "@/lib/api/client";
import { getDashboardSummary, getYearlyReport } from "@/lib/api/dashboard";
import { getInProgressGoals } from "@/lib/api/goals";
import { getUser } from "@/lib/auth";
import {
  currentMonth,
  formatAmount,
  formatDateTime,
  monthLabel,
  resolveCategoryMeta,
  shiftMonth,
} from "@/lib/format";
import type { Category, DashboardSummary, Goal, YearlyReport } from "@/types/finance";

// Donut: the 4 biggest categories + "Other" (fallback colors, used only if a category color is unknown)
const SLICE_COLORS = ["#00685f", "#008378", "#316763", "#f59e0b"];
const OTHER_COLOR = "#6d7a77";

const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "-" : ""}${formatAmount(n)}`;

function DashboardContent() {
  const searchParams = useSearchParams();
  const params = {
    onboarding: searchParams.get("onboarding") ?? undefined,
  };
  const { locale, dict, t, categoryLabel } = useLanguage();

  const [month, setMonth] = useState(currentMonth());
  // First month the user can browse = month the account was created
  const [minMonth, setMinMonth] = useState(currentMonth());
  const year = Number(month.slice(0, 4));

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [yearly, setYearly] = useState<YearlyReport | null>(null);
  const [yearlyError, setYearlyError] = useState<string | null>(null);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [firstName, setFirstName] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    const user = getUser();
    setFirstName((user?.full_name ?? "").split(" ")[0]);

    const created = (user as { created_at?: string } | null)?.created_at;
    if (created) {
      const d = new Date(created);
      if (!Number.isNaN(d.getTime())) {
        setMinMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
      }
    }

    getCategories()
      .then(setCategories)
      .catch(() => {
        /* only needed for the "Add transaction" modal */
      });
  }, []);

  // Monthly summary + goals
  useEffect(() => {
    let cancelled = false;
    setSummaryLoading(true);
    setSummaryError(null);

    getDashboardSummary(month)
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setSummaryError(getErrorMessage(err, dict.dashboard.loadErrorFallback));
        }
      })
      .finally(() => {
        if (!cancelled) setSummaryLoading(false);
      });

    getInProgressGoals()
      .then((g) => {
        if (!cancelled) setGoals(g);
      })
      .catch(() => {
        if (!cancelled) setGoals([]);
      });

    return () => {
      cancelled = true;
    };
  }, [month, reloadKey, dict.dashboard.loadErrorFallback]);

  // Yearly chart: reload when the year changes (or after a new transaction)
  useEffect(() => {
    let cancelled = false;
    setYearlyError(null);

    getYearlyReport(year)
      .then((data) => {
        if (!cancelled) setYearly(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setYearlyError(getErrorMessage(err, dict.dashboard.chartLoadError));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [year, reloadKey, dict.dashboard.chartLoadError]);

  // Top 4 categories + "Other"
  const slices: DonutSlice[] = useMemo(() => {
    const list = summary?.spending_by_category ?? [];
    const catByName = new Map(categories.map((c) => [c.name, c]));
    const top = list.slice(0, 4).map((c, i) => {
      const rawName = c.category || "";
      const matched = catByName.get(rawName);
      return {
        name: rawName
          ? categoryLabel(rawName, matched?.is_default)
          : dict.common.uncategorized,
        amount: c.amount,
        color: matched?.color ?? SLICE_COLORS[i],
      };
    });
    const rest = list.slice(4);
    if (rest.length > 0) {
      top.push({
        name: dict.common.other,
        amount: rest.reduce((s, c) => s + c.amount, 0),
        color: OTHER_COLOR,
      });
    }
    return top;
  }, [summary, categories, categoryLabel, dict.common.uncategorized, dict.common.other]);

  const totalSpent = summary?.expenses ?? 0;
  const sliceTotal = slices.reduce((s, x) => s + x.amount, 0);

  const topGoals = useMemo(() => {
    const progress = (g: Goal) => {
      const t = Number(g.target_amount);
      return t > 0 ? Number(g.current_amount) / t : 0;
    };
    return [...goals].sort((a, b) => progress(b) - progress(a)).slice(0, 3);
  }, [goals]);

  const income = summary?.income ?? 0;
  const expenses = summary?.expenses ?? 0;
  const expensesOfIncome = income > 0 ? (expenses / income) * 100 : null;

  const canGoBack = month > minMonth;
  const currentMonthStr = monthLabel(month, locale);

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-gutter-lg pb-space-xl">
      {/* Greeting + actions */}
      <div className="flex flex-col justify-between gap-space-md pt-space-xs sm:flex-row sm:items-end">
        <div>
          <h1 className="mt-0.5 font-headline-lg text-2xl sm:text-headline-lg tracking-tight text-on-surface">
            {firstName
              ? t(dict.dashboard.welcomeBackName, { name: firstName })
              : dict.dashboard.welcomeBack}
          </h1>
          <p className="font-body-md text-sm sm:text-body-md text-outline">
            {t(dict.dashboard.summarySubtitle, { month: currentMonthStr })}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-space-sm w-full sm:w-auto">
          {/* Month stepper */}
          <div className="flex h-10 items-center rounded-xl bg-surface-container-lowest text-xs font-medium text-on-surface shadow-sm">
            <button
              type="button"
              aria-label={dict.dashboard.previousMonth}
              onClick={() => canGoBack && setMonth((m) => shiftMonth(m, -1))}
              disabled={!canGoBack}
              className="flex h-10 w-9 items-center justify-center rounded-s-xl text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-outline"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </button>
            <span className="flex min-w-[8.5rem] sm:min-w-[9.5rem] items-center justify-center gap-1.5 px-2">
              <CalendarDays className="h-4 w-4 text-outline" />
              {currentMonthStr}
            </span>
            <button
              type="button"
              aria-label={dict.dashboard.nextMonth}
              onClick={() => setMonth((m) => shiftMonth(m, 1))}
              className="flex h-10 w-9 items-center justify-center rounded-e-xl text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex h-10 items-center justify-center gap-space-xs rounded-xl bg-primary px-space-md font-label-lg text-on-primary shadow-sm transition-all hover:bg-primary-container shrink-0"
          >
            <Plus className="h-[18px] w-[18px]" />
            <span>{dict.dashboard.addTransaction}</span>
          </button>
        </div>
      </div>

      {summaryError ? (
        <div className="flex flex-col items-center justify-center rounded-xl bg-surface-container-lowest px-space-md py-20 text-center shadow-sm">
          <div className="mb-space-md flex h-16 w-16 items-center justify-center rounded-full bg-error-container text-error">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h3 className="mb-space-xs font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
            {dict.dashboard.loadErrorTitle}
          </h3>
          <p className="mb-space-lg max-w-md font-body-md text-body-md text-on-surface-variant">
            {summaryError}
          </p>
          <button
            type="button"
            onClick={reload}
            className="flex items-center gap-space-xs rounded-lg bg-primary px-space-md py-2.5 font-semibold text-on-primary shadow-md transition-all hover:bg-primary-container"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{dict.common.tryAgain}</span>
          </button>
        </div>
      ) : !summary && summaryLoading ? (
        <div className="space-y-gutter-lg">
          <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-xl bg-surface-container-lowest" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-xl bg-surface-container-lowest" />
        </div>
      ) : summary ? (
        <div className={`space-y-gutter-lg transition-opacity ${summaryLoading ? "opacity-60" : ""}`}>
          {/* 4 metric cards */}
          <StaggerContainer className="grid grid-cols-1 gap-gutter md:grid-cols-2 xl:grid-cols-4">
            <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md uppercase tracking-wider text-outline">
                  {dict.dashboard.currentBalance}
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-container text-primary">
                  <Wallet className="h-[22px] w-[22px]" />
                </div>
              </div>
              <div className="mt-space-md">
                <div
                  className={`font-metric-tabular text-2xl sm:text-headline-lg font-bold tracking-tight tabular-nums truncate ${
                    summary.current_balance < 0 ? "text-error" : "text-on-surface"
                  }`}
                >
                  <span dir="ltr">
                    {summary.current_balance < 0 ? "-" : ""}
                    <AnimatedNumber value={Math.abs(summary.current_balance)} format={formatAmount} />
                  </span>{" "}
                  {dict.common.currency}
                </div>
                <div className="mt-space-sm font-label-sm text-label-sm text-outline truncate">
                  {t(dict.dashboard.startingBalance, {
                    amount: formatAmount(summary.initial_balance),
                    currency: dict.common.currency,
                  })}
                </div>
              </div>
            </StaggerItem>

            <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md uppercase tracking-wider text-outline">
                  {dict.dashboard.monthIncome}
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-container text-primary">
                  <ArrowDownLeft className="h-[22px] w-[22px]" />
                </div>
              </div>
              <div className="mt-space-md">
                <div className="font-metric-tabular text-2xl sm:text-headline-lg font-bold tracking-tight tabular-nums text-on-surface truncate">
                  <AnimatedNumber value={income} format={formatAmount} /> {dict.common.currency}
                </div>
                <div className="mt-space-sm font-label-sm text-label-sm text-outline truncate">
                  {t(dict.dashboard.receivedIn, { month: currentMonthStr })}
                </div>
              </div>
            </StaggerItem>

            <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md uppercase tracking-wider text-outline">
                  {dict.dashboard.monthExpenses}
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-error-container text-error">
                  <ArrowUpRight className="h-[22px] w-[22px]" />
                </div>
              </div>
              <div className="mt-space-md">
                <div className="font-metric-tabular text-2xl sm:text-headline-lg font-bold tracking-tight tabular-nums text-on-surface truncate">
                  <AnimatedNumber value={expenses} format={formatAmount} /> {dict.common.currency}
                </div>
                <div className="mt-space-sm flex items-center gap-space-xs">
                  {expensesOfIncome !== null && (
                    <span className="inline-flex items-center rounded-full bg-secondary-container px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-secondary-container">
                      <AnimatedNumber value={expensesOfIncome} format={(v) => v.toFixed(1)} />%
                    </span>
                  )}
                  <span className="font-label-sm text-label-sm text-outline">
                    {dict.dashboard.ofIncome}
                  </span>
                </div>
              </div>
            </StaggerItem>

            <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md uppercase tracking-wider text-outline">
                  {dict.dashboard.monthSavings}
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-container text-primary">
                  <PiggyBank className="h-[22px] w-[22px]" />
                </div>
              </div>
              <div className="mt-space-md">
                <div
                  className={`font-metric-tabular text-2xl sm:text-headline-lg font-bold tracking-tight tabular-nums truncate ${
                    summary.savings < 0 ? "text-error" : "text-on-surface"
                  }`}
                >
                  <span dir="ltr">
                    {summary.savings < 0 ? "-" : ""}
                    <AnimatedNumber value={Math.abs(summary.savings)} format={formatAmount} />
                  </span>{" "}
                  {dict.common.currency}
                </div>
                <div className="mt-space-sm flex items-center gap-space-xs">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 font-label-sm text-label-sm font-semibold ${
                      summary.savings_rate < 0
                        ? "bg-error-container text-on-error-container"
                        : "bg-secondary-container text-on-secondary-container"
                    }`}
                  >
                    <AnimatedNumber value={summary.savings_rate} format={(v) => String(Math.round(v))} />%
                  </span>
                  <span className="font-label-sm text-label-sm text-outline">
                    {dict.dashboard.savingsRate}
                  </span>
                </div>
              </div>
            </StaggerItem>
          </StaggerContainer>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-gutter lg:grid-cols-12">
            {/* Income vs Expenses */}
            <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-7">
              <div>
                <div className="mb-space-md flex flex-col justify-between gap-space-sm sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface">
                      {dict.dashboard.incomeVsExpenses}
                    </h2>
                    <p className="font-body-sm text-body-sm text-outline">
                      {t(dict.dashboard.monthlyCashflowAcross, { year })}
                    </p>
                  </div>
                  <div className="flex items-center gap-space-md">
                    <div className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-sm bg-primary" />
                      <span className="font-label-md text-label-md text-on-surface-variant">
                        {dict.common.income}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-sm bg-error" />
                      <span className="font-label-md text-label-md text-on-surface-variant">
                        {dict.common.expenses}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative h-[260px] w-full pt-4 overflow-x-auto">
                  <div className="h-full min-w-[500px] sm:min-w-0">
                    {yearlyError ? (
                      <div className="flex h-full items-center justify-center gap-2 text-error">
                        <AlertCircle className="h-4 w-4" />
                        <span className="font-body-sm text-body-sm">{yearlyError}</span>
                      </div>
                    ) : yearly ? (
                      <CashflowChart months={yearly.months} activeMonth={Number(month.slice(5, 7))} />
                    ) : (
                      <div className="h-full animate-pulse rounded-lg bg-surface-container-low" />
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-space-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-t border-surface-container-high pt-space-md font-label-sm text-outline">
                <span>
                  {dict.dashboard.netCashflowThisMonth}{" "}
                  <strong
                    className={`font-semibold ${summary.savings < 0 ? "text-error" : "text-on-surface"}`}
                  >
                    <span dir="ltr">{signed(summary.savings)}</span> {dict.common.currency}
                  </strong>
                </span>
                <span className="flex items-center gap-1 font-medium text-primary">
                  <TrendingUp className="h-4 w-4" />{" "}
                  {t(dict.dashboard.savingsRateLabel, { rate: summary.savings_rate })}
                </span>
              </div>
            </div>

            {/* Spending by category */}
            <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-5">
              <div>
                <div className="mb-space-sm flex items-center justify-between">
                  <h2 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface">
                    {dict.dashboard.spendingByCategory}
                  </h2>
                  <span className="font-label-md text-label-md text-outline">
                    {currentMonthStr}
                  </span>
                </div>
                <p className="mb-space-md font-body-sm text-body-sm text-outline">
                  {dict.dashboard.breakdownOutflow}
                </p>
                <div className="my-space-xs flex items-center justify-center">
                  <SpendingDonut slices={slices} total={totalSpent} />
                </div>
              </div>

              <div className="mt-space-md space-y-space-xs border-t border-surface-container-high pt-space-sm">
                {slices.length === 0 ? (
                  <p className="py-2 text-center font-body-sm text-body-sm text-outline">
                    {t(dict.dashboard.noSpendingRecorded, { month: currentMonthStr })}
                  </p>
                ) : (
                  slices.map((s) => {
                    const pct = sliceTotal > 0 ? (s.amount / sliceTotal) * 100 : 0;
                    return (
                      <div key={s.name} className="flex items-center justify-between py-1 text-body-sm">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: s.color }}
                          />
                          <span className="truncate font-body-md text-on-surface">{s.name}</span>
                        </div>
                        <div className="flex items-center gap-space-md font-metric-tabular tabular-nums">
                          <span className="text-label-sm text-outline">
                            {pct >= 10 ? Math.round(pct) : pct.toFixed(1)}%
                          </span>
                          <span className="whitespace-nowrap font-semibold text-on-surface">
                            {formatAmount(s.amount)} {dict.common.currency}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* AI Smart Insights */}
          <AiSmartInsights
            month={month}
            summary={summary}
            goals={goals}
            onSelectCurrentMonth={() => setMonth(currentMonth())}
          />

          {/* Recent transactions + goals */}
          <div className="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
            <div className="flex flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm lg:col-span-7">
              <div className="flex items-center justify-between p-space-lg pb-space-md">
                <div>
                  <h2 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface">
                    {dict.dashboard.recentTransactions}
                  </h2>
                  <p className="font-body-sm text-body-sm text-outline">
                    {dict.dashboard.latestOperations}
                  </p>
                </div>
                <Link
                  href="/transactions"
                  className="inline-flex items-center gap-1 font-label-md text-primary transition-colors hover:text-primary-container"
                >
                  <span className="font-semibold">{dict.dashboard.seeAll}</span>
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </div>

              {summary.recent_transactions.length === 0 ? (
                <p className="px-space-lg pb-space-xl pt-space-md text-center font-body-md text-body-md text-on-surface-variant">
                  {dict.dashboard.noTransactionsYet}
                </p>
              ) : (
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-[440px] border-collapse text-start">
                    <thead>
                      <tr className="bg-secondary-container/40 dark:bg-surface-container-low font-label-sm uppercase tracking-wider text-on-secondary-fixed-variant dark:text-secondary border-b border-transparent dark:border-surface-container-high">
                        <th className="px-space-md py-space-sm font-semibold">{dict.dashboard.colDate}</th>
                        <th className="px-space-sm py-space-sm font-semibold">{dict.dashboard.colName}</th>
                        <th className="px-space-sm py-space-sm font-semibold">{dict.dashboard.colCategory}</th>
                        <th className="px-space-md py-space-sm text-end font-semibold">{dict.dashboard.colAmount}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container-high font-body-sm">
                      {summary.recent_transactions.map((tx) => {
                        const when = formatDateTime(tx.created_at, locale);
                        const isExpense = tx.type === "expense";
                        const cat = resolveCategoryMeta(tx.category, locale);
                        const title = tx.name || tx.description || "—";
                        const subtitle = tx.name ? tx.description : null;
                        return (
                          <tr key={tx.id} className="transition-colors hover:bg-surface-container-low">
                            <td className="whitespace-nowrap px-space-md py-space-md text-outline">
                              {when.highlight ? (
                                <>
                                  <span className="font-semibold text-on-surface">{when.day}</span>
                                  {when.time && <>, {when.time}</>}
                                </>
                              ) : (
                                when.day
                              )}
                            </td>
                            <td className="px-space-sm py-space-md">
                              <div className="flex max-w-[190px] flex-col">
                                <span className="truncate font-medium text-on-surface">{title}</span>
                                {subtitle && (
                                  <span className="truncate text-xs text-outline">{subtitle}</span>
                                )}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-space-sm py-space-md">
                              <span
                                className="inline-block rounded-full px-2.5 py-1 text-label-sm font-medium"
                                style={{ backgroundColor: `${cat.color}1A`, color: cat.color }}
                              >
                                {cat.name}
                              </span>
                            </td>
                            <td
                              className={`whitespace-nowrap px-space-md py-space-md text-end font-metric-tabular font-bold tabular-nums ${
                                isExpense ? "text-error" : "text-primary"
                              }`}
                            >
                              <span dir="ltr">
                                {isExpense ? "-" : "+"}
                                {formatAmount(tx.amount)}
                              </span>{" "}
                              {dict.common.currency}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-surface-container-high bg-surface-container-lowest p-space-md font-label-sm text-outline">
                {summary.recent_transactions.length === 1
                  ? dict.dashboard.showingLatestOne
                  : t(dict.dashboard.showingLatestMany, {
                      count: summary.recent_transactions.length,
                    })}
              </div>
            </div>

            {/* Goals */}
            <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-5">
              <div>
                <div className="mb-space-md flex items-center justify-between">
                  <div>
                    <h2 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface">
                      {dict.dashboard.savingGoals}
                    </h2>
                    <p className="font-body-sm text-body-sm text-outline">
                      {formatAmount(summary.goals.saved)} / {formatAmount(summary.goals.target)}{" "}
                      {dict.common.currency}
                      {" • "}
                      {t(dict.dashboard.activeGoalsCount, { count: summary.goals.active_count })}
                    </p>
                  </div>
                  <Link
                    href="/goals"
                    className="inline-flex items-center gap-1 font-label-md text-primary transition-colors hover:text-primary-container"
                  >
                    <span className="font-semibold">{dict.dashboard.seeAll}</span>
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                  </Link>
                </div>

                {topGoals.length === 0 ? (
                  <p className="py-space-lg text-center font-body-md text-body-md text-on-surface-variant">
                    {dict.dashboard.noActiveGoalsYet}
                  </p>
                ) : (
                  <div className="space-y-space-md">
                    {topGoals.map((g) => {
                      const current = Number(g.current_amount);
                      const target = Number(g.target_amount);
                      const pctRaw = target > 0 ? (current / target) * 100 : 0;
                      const pct = pctRaw >= 100 ? 100 : Math.floor(pctRaw);
                      return (
                        <div
                          key={g.id}
                          className="flex flex-col gap-space-sm rounded-xl bg-surface-container-low p-space-md transition-all hover:shadow-sm"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex min-w-0 items-center gap-space-sm">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container-lowest text-primary shadow-sm">
                                <CategoryIcon name={g.icon} className="h-[22px] w-[22px]" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <h3 className="truncate font-headline-sm text-[15px] font-semibold leading-tight text-on-surface">
                                    {g.name}
                                  </h3>
                                  {pct >= 90 && (
                                    <span className="rounded bg-secondary-container px-1.5 py-0.5 text-[10px] font-semibold uppercase text-on-secondary-container">
                                      {dict.dashboard.almostThere}
                                    </span>
                                  )}
                                </div>
                                {g.description && (
                                  <span className="block truncate font-label-sm text-outline">
                                    {g.description}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="font-label-md font-bold text-primary">{pct}%</span>
                          </div>

                          <AnimatedProgressBar
                            percentage={Math.min(100, pctRaw)}
                            className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-high"
                            barClassName="h-full rounded-full bg-primary"
                          />

                          <div className="flex flex-wrap items-center justify-between gap-1 font-label-sm text-outline">
                            <span className="truncate">
                              {dict.dashboard.currentLabel}{" "}
                              <strong className="font-metric-tabular font-semibold text-on-surface">
                                {formatAmount(current)} {dict.common.currency}
                              </strong>
                            </span>
                            <span className="truncate">
                              {dict.dashboard.targetLabel}{" "}
                              <strong className="font-metric-tabular font-semibold text-on-surface">
                                {formatAmount(target)} {dict.common.currency}
                              </strong>
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <Link
                href="/goals"
                className="mt-space-md flex w-full items-center justify-center gap-space-xs rounded-xl bg-surface-container px-space-md py-2.5 font-label-lg text-on-surface transition-colors hover:bg-surface-container-high"
              >
                <Plus className="h-[18px] w-[18px]" />
                <span>{dict.dashboard.createNewGoal}</span>
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      <TransactionModal
        open={modalOpen}
        categories={categories}
        transaction={null}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
      />

      <InitialBalanceDialog
        initialOpen={params.onboarding === "1"}
        onSuccess={reload}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1440px] space-y-gutter-lg pb-space-xl">
          <div className="h-10 w-64 animate-pulse rounded-xl bg-surface-container-low" />
          <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-xl bg-surface-container-lowest"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-xl bg-surface-container-lowest" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
