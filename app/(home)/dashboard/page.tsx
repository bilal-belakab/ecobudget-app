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

    // "YYYY-MM" (local time) of the account creation date, from created_at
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
        if (!cancelled) setSummaryError(getErrorMessage(err, "Could not load the dashboard."));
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
  }, [month, reloadKey]);

  // Yearly chart: reload when the year changes (or after a new transaction)
  useEffect(() => {
    let cancelled = false;
    setYearlyError(null);

    getYearlyReport(year)
      .then((data) => {
        if (!cancelled) setYearly(data);
      })
      .catch((err) => {
        if (!cancelled) setYearlyError(getErrorMessage(err, "Could not load the chart."));
      });

    return () => {
      cancelled = true;
    };
  }, [year, reloadKey]);

  // Top 4 categories + "Other"
  const slices: DonutSlice[] = useMemo(() => {
    const list = summary?.spending_by_category ?? [];
    // The summary only sends the category NAME, so the color comes from /categories
    const colorByName = new Map(categories.map((c) => [c.name, c.color]));
    const top = list.slice(0, 4).map((c, i) => {
      const categoryName = c.category || "Uncategorized";
      return {
        name: categoryName,
        amount: c.amount,
        color: colorByName.get(categoryName) ?? SLICE_COLORS[i], // fallback if the name isn't found
      };
    });
    const rest = list.slice(4);
    if (rest.length > 0) {
      top.push({
        name: "Other",
        amount: rest.reduce((s, c) => s + c.amount, 0),
        color: OTHER_COLOR,
      });
    }
    return top;
  }, [summary, categories]);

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

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-gutter-lg pb-space-xl">
      {/* Greeting + actions */}
      <div className="flex flex-col justify-between gap-space-md pt-space-xs sm:flex-row sm:items-end">
        <div>
          <h1 className="mt-0.5 font-headline-lg text-2xl sm:text-headline-lg tracking-tight text-on-surface">
            Welcome back{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="font-body-md text-sm sm:text-body-md text-outline">
            Here is a summary of your cashflow and savings performance for {monthLabel(month)}.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-space-sm w-full sm:w-auto">
          {/* Month stepper */}
          <div className="flex h-10 items-center rounded-xl bg-surface-container-lowest text-xs font-medium text-on-surface shadow-sm">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => canGoBack && setMonth((m) => shiftMonth(m, -1))}
              disabled={!canGoBack}
              className="flex h-10 w-9 items-center justify-center rounded-l-xl text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-outline"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="flex min-w-[8.5rem] sm:min-w-[9.5rem] items-center justify-center gap-1.5 px-2">
              <CalendarDays className="h-4 w-4 text-outline" />
              {monthLabel(month)}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setMonth((m) => shiftMonth(m, 1))}
              className="flex h-10 w-9 items-center justify-center rounded-r-xl text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex h-10 items-center justify-center gap-space-xs rounded-xl bg-primary px-space-md font-label-lg text-on-primary shadow-sm transition-all hover:bg-primary-container shrink-0"
          >
            <Plus className="h-[18px] w-[18px]" />
            <span>Add transaction</span>
          </button>
        </div>
      </div>

      {summaryError ? (
        <div className="flex flex-col items-center justify-center rounded-xl bg-surface-container-lowest px-space-md py-20 text-center shadow-sm">
          <div className="mb-space-md flex h-16 w-16 items-center justify-center rounded-full bg-error-container text-error">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h3 className="mb-space-xs font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
            Couldn&apos;t load the dashboard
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
            <span>Try again</span>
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
                  Current balance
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
                  {summary.current_balance < 0 ? "-" : ""}
                  <AnimatedNumber value={Math.abs(summary.current_balance)} format={formatAmount} /> DZD
                </div>
                <div className="mt-space-sm font-label-sm text-label-sm text-outline truncate">
                  Starting balance: {formatAmount(summary.initial_balance)} DZD
                </div>
              </div>
            </StaggerItem>

            <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md uppercase tracking-wider text-outline">
                  Month Income
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-container text-primary">
                  <ArrowDownLeft className="h-[22px] w-[22px]" />
                </div>
              </div>
              <div className="mt-space-md">
                <div className="font-metric-tabular text-2xl sm:text-headline-lg font-bold tracking-tight tabular-nums text-on-surface truncate">
                  <AnimatedNumber value={income} format={formatAmount} /> DZD
                </div>
                <div className="mt-space-sm font-label-sm text-label-sm text-outline truncate">
                  received in {monthLabel(month)}
                </div>
              </div>
            </StaggerItem>

            <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md uppercase tracking-wider text-outline">
                  Month Expenses
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-error-container text-error">
                  <ArrowUpRight className="h-[22px] w-[22px]" />
                </div>
              </div>
              <div className="mt-space-md">
                <div className="font-metric-tabular text-2xl sm:text-headline-lg font-bold tracking-tight tabular-nums text-on-surface truncate">
                  <AnimatedNumber value={expenses} format={formatAmount} /> DZD
                </div>
                <div className="mt-space-sm flex items-center gap-space-xs">
                  {expensesOfIncome !== null && (
                    <span className="inline-flex items-center rounded-full bg-secondary-container px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-secondary-container">
                      <AnimatedNumber value={expensesOfIncome} format={(v) => v.toFixed(1)} />%
                    </span>
                  )}
                  <span className="font-label-sm text-label-sm text-outline">of income</span>
                </div>
              </div>
            </StaggerItem>

            <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md uppercase tracking-wider text-outline">
                  Month Savings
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
                  {summary.savings < 0 ? "-" : ""}
                  <AnimatedNumber value={Math.abs(summary.savings)} format={formatAmount} /> DZD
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
                  <span className="font-label-sm text-label-sm text-outline">savings rate</span>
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
                      Income vs Expenses
                    </h2>
                    <p className="font-body-sm text-body-sm text-outline">
                      Monthly cashflow across {year}
                    </p>
                  </div>
                  <div className="flex items-center gap-space-md">
                    <div className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-sm bg-primary" />
                      <span className="font-label-md text-label-md text-on-surface-variant">Income</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-sm bg-error" />
                      <span className="font-label-md text-label-md text-on-surface-variant">Expenses</span>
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
                  Net cashflow this month:{" "}
                  <strong
                    className={`font-semibold ${summary.savings < 0 ? "text-error" : "text-on-surface"}`}
                  >
                    {signed(summary.savings)} DZD
                  </strong>
                </span>
                <span className="flex items-center gap-1 font-medium text-primary">
                  <TrendingUp className="h-4 w-4" /> {summary.savings_rate}% Savings Rate
                </span>
              </div>
            </div>

            {/* Spending by category */}
            <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-5">
              <div>
                <div className="mb-space-sm flex items-center justify-between">
                  <h2 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface">
                    Spending by category
                  </h2>
                  <span className="font-label-md text-label-md text-outline">{monthLabel(month)}</span>
                </div>
                <p className="mb-space-md font-body-sm text-body-sm text-outline">
                  Breakdown of this month&apos;s outflow
                </p>
                <div className="my-space-xs flex items-center justify-center">
                  <SpendingDonut slices={slices} total={totalSpent} />
                </div>
              </div>

              <div className="mt-space-md space-y-space-xs border-t border-surface-container-high pt-space-sm">
                {slices.length === 0 ? (
                  <p className="py-2 text-center font-body-sm text-body-sm text-outline">
                    No spending recorded in {monthLabel(month)}.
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
                            {formatAmount(s.amount)} DZD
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
                    Recent transactions
                  </h2>
                  <p className="font-body-sm text-body-sm text-outline">
                    Your latest operations
                  </p>
                </div>
                <Link
                  href="/transactions"
                  className="inline-flex items-center gap-1 font-label-md text-primary transition-colors hover:text-primary-container"
                >
                  <span className="font-semibold">See all</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              {summary.recent_transactions.length === 0 ? (
                <p className="px-space-lg pb-space-xl pt-space-md text-center font-body-md text-body-md text-on-surface-variant">
                  No transactions yet.
                </p>
              ) : (
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-[520px] border-collapse text-left">
                    <thead>
                      <tr className="bg-secondary-container/40 dark:bg-surface-container-low font-label-sm uppercase tracking-wider text-on-secondary-fixed-variant dark:text-secondary border-b border-transparent dark:border-surface-container-high">
                        <th className="px-space-lg py-space-sm font-semibold">Date</th>
                        <th className="px-space-md py-space-sm font-semibold">Name</th>
                        <th className="px-space-md py-space-sm font-semibold">Category</th>
                        <th className="px-space-lg py-space-sm text-right font-semibold">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container-high font-body-sm">
                      {summary.recent_transactions.map((t) => {
                        const when = formatDateTime(t.created_at);
                        const isExpense = t.type === "expense";
                        const cat = resolveCategoryMeta(t.category);
                        // older rows have no name: show their description as the title instead
                        const title = t.name || t.description || "—";
                        const subtitle = t.name ? t.description : null;
                        return (
                          <tr key={t.id} className="transition-colors hover:bg-surface-container-low">
                            <td className="whitespace-nowrap px-space-lg py-space-md text-outline">
                              {when.highlight ? (
                                <>
                                  <span className="font-semibold text-on-surface">{when.day}</span>
                                  {when.time && <>, {when.time}</>}
                                </>
                              ) : (
                                when.day
                              )}
                            </td>
                            <td className="px-space-md py-space-md">
                              <div className="flex max-w-[240px] flex-col">
                                <span className="truncate font-medium text-on-surface">{title}</span>
                                {subtitle && (
                                  <span className="truncate text-xs text-outline">{subtitle}</span>
                                )}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-space-md py-space-md">
                              <span
                                className="inline-block rounded-full px-2.5 py-1 text-label-sm font-medium"
                                style={{ backgroundColor: `${cat.color}1A`, color: cat.color }}
                              >
                                {cat.name}
                              </span>
                            </td>
                            <td
                              className={`whitespace-nowrap px-space-lg py-space-md text-right font-metric-tabular font-bold tabular-nums ${
                                isExpense ? "text-error" : "text-primary"
                              }`}
                            >
                              {isExpense ? "-" : "+"}
                              {formatAmount(t.amount)} DZD
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-surface-container-high bg-surface-container-lowest p-space-md font-label-sm text-outline">
                Showing the latest {summary.recent_transactions.length}{" "}
                {summary.recent_transactions.length === 1 ? "transaction" : "transactions"}
              </div>
            </div>

            {/* Goals */}
            <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-5">
              <div>
                <div className="mb-space-md flex items-center justify-between">
                  <div>
                    <h2 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface">
                      Saving goals
                    </h2>
                    <p className="font-body-sm text-body-sm text-outline">
                      {formatAmount(summary.goals.saved)} / {formatAmount(summary.goals.target)} DZD
                      {" • "}
                      {summary.goals.active_count} active
                    </p>
                  </div>
                  <Link
                    href="/goals"
                    className="inline-flex items-center gap-1 font-label-md text-primary transition-colors hover:text-primary-container"
                  >
                    <span className="font-semibold">See all</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>

                {topGoals.length === 0 ? (
                  <p className="py-space-lg text-center font-body-md text-body-md text-on-surface-variant">
                    No active goals yet.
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
                                      Almost there!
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
                              Current:{" "}
                              <strong className="font-metric-tabular font-semibold text-on-surface">
                                {formatAmount(current)} DZD
                              </strong>
                            </span>
                            <span className="truncate">
                              Target:{" "}
                              <strong className="font-metric-tabular font-semibold text-on-surface">
                                {formatAmount(target)} DZD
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
                <span>Create new saving goal</span>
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