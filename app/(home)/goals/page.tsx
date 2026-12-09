"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowUpDown,
  ChevronDown,
  Flag,
  PiggyBank,
  Plus,
  RefreshCw,
  Search,
  Target,
  TrendingUp,
} from "lucide-react";

import { GoalCard } from "@/components/goals/goal-card";
import { GoalModal } from "@/components/goals/goal-modal";
import { HistoryModal } from "@/components/goals/history-modal";
import { MoneyModal, type MoneyMode } from "@/components/goals/money-modal";
import { AnimatedNumber, SPRING_SNAPPY, StaggerContainer, StaggerItem } from "@/components/motion/primitives";
import { ConfirmDialog } from "@/components/transactions/confirm-dialog";
import { useLanguage } from "@/context/language-context";
import { useUndo } from "@/context/undo-context";
import { getErrorMessage } from "@/lib/api/client";
import {
  achieveGoal,
  cancelGoal,
  createGoal,
  deleteGoal,
  getAllGoals,
  reactivateGoal,
} from "@/lib/api/goals";
import { formatAmount } from "@/lib/format";
import type { Goal, GoalStatus } from "@/types/finance";

type Filter = "all" | GoalStatus;
type Sort = "newest" | "progress" | "target" | "name";

const progressOf = (g: Goal) => {
  const t = Number(g.target_amount);
  return t > 0 ? Number(g.current_amount) / t : 0;
};

export default function GoalsPage() {
  const { showUndo } = useUndo();
  const { locale, dict, t } = useLanguage();
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("newest");

  // modals
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [money, setMoney] = useState<{ mode: MoneyMode; goal: Goal } | null>(null);
  const [historyGoal, setHistoryGoal] = useState<Goal | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Goal | null>(null);
  const [achieveTarget, setAchieveTarget] = useState<Goal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getAllGoals()
      .then((data) => {
        if (!cancelled) setGoals(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, dict.goals.loadErrorFallback));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey, dict.goals.loadErrorFallback]);

  const all = goals ?? [];

  const counts = {
    all: all.length,
    in_progress: all.filter((g) => g.status === "in_progress").length,
    completed: all.filter((g) => g.status === "completed").length,
    achieved: all.filter((g) => g.status === "achieved").length,
    canceled: all.filter((g) => g.status === "canceled").length,
  };

  const active = all.filter((g) => g.status === "in_progress" || g.status === "completed");
  const totalSaved = active.reduce((s, g) => s + Number(g.current_amount), 0);
  const totalTarget = active.reduce((s, g) => s + Number(g.target_amount), 0);
  const totalRemaining = all
    .filter((g) => g.status === "in_progress")
    .reduce((s, g) => s + Math.max(0, Number(g.target_amount) - Number(g.current_amount)), 0);
  const savedPct = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = all.filter(
      (g) => (filter === "all" || g.status === filter) && g.name.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      switch (sort) {
        case "progress":
          return progressOf(b) - progressOf(a);
        case "target":
          return Number(b.target_amount) - Number(a.target_amount);
        case "name":
          return a.name.localeCompare(b.name, locale);
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });
  }, [all, filter, query, sort, locale]);

  function openCreate() {
    setEditing(null);
    setGoalModalOpen(true);
  }

  function openEdit(g: Goal) {
    setEditing(g);
    setGoalModalOpen(true);
  }

  async function handleReactivate(g: Goal) {
    setBusyId(g.id);
    setActionError(null);
    try {
      await reactivateGoal(g.id);
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setConfirming(true);
    setConfirmError(null);
    try {
      await cancelGoal(cancelTarget.id);
      setCancelTarget(null);
      reload();
    } catch (err) {
      setConfirmError(getErrorMessage(err));
    } finally {
      setConfirming(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setConfirming(true);
    setConfirmError(null);
    try {
      await deleteGoal(target.id);
      setDeleteTarget(null);
      reload();

      showUndo({
        message: t(dict.goals.deletedToast, { name: target.name }),
        onUndo: async () => {
          await createGoal({
            name: target.name,
            description: target.description ?? undefined,
            target_amount: Number(target.target_amount),
            icon: target.icon,
          });
          reload();
          window.dispatchEvent(new CustomEvent("ecobudget:data-changed", { detail: { type: "goal" } }));
        },
      });
    } catch (err) {
      setConfirmError(getErrorMessage(err));
    } finally {
      setConfirming(false);
    }
  }

  async function confirmAchieve() {
    if (!achieveTarget) return;
    setConfirming(true);
    setConfirmError(null);
    try {
      await achieveGoal(achieveTarget.id);
      setAchieveTarget(null);
      reload();
    } catch (err) {
      setConfirmError(getErrorMessage(err));
    } finally {
      setConfirming(false);
    }
  }

  const sortLabels: Record<Sort, string> = {
    newest: dict.goals.sortNewest,
    progress: dict.goals.sortProgress,
    target: dict.goals.sortTarget,
    name: dict.goals.sortName,
  };

  const tabs: [Filter, string][] = [
    ["all", t(dict.goals.tabAll, { count: counts.all })],
    ["in_progress", t(dict.goals.tabInProgress, { count: counts.in_progress })],
    ["completed", t(dict.goals.tabCompleted, { count: counts.completed })],
    ["achieved", t(dict.goals.tabAchieved, { count: counts.achieved })],
    ["canceled", t(dict.goals.tabCanceled, { count: counts.canceled })],
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col pb-space-xl">
      {/* Header */}
      <header className="mb-space-lg flex flex-col justify-between gap-space-md pt-space-xs sm:flex-row sm:items-end">
        <div className="flex flex-col gap-space-xs">
          <h1 className="font-headline-display text-2xl sm:text-headline-display tracking-tight text-on-surface">
            {dict.goals.title}
          </h1>
          <p className="max-w-2xl font-body-md text-sm sm:text-body-md text-on-surface-variant">
            {dict.goals.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex h-10 shrink-0 items-center gap-space-xs self-start rounded-lg bg-primary px-space-lg font-label-lg text-label-lg font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-container sm:self-auto"
        >
          <Plus className="h-5 w-5" />
          <span>{dict.goals.newGoal}</span>
        </button>
      </header>

      {/* Overview cards */}
      <StaggerContainer className="mb-space-lg grid grid-cols-1 gap-space-md md:grid-cols-3">
        <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-start justify-between">
            <span className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-outline">
              {dict.goals.totalSaved}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
              <PiggyBank className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-space-md">
            <div className="font-metric-tabular text-2xl sm:text-metric-tabular font-bold tracking-tight text-on-surface truncate">
              <AnimatedNumber value={totalSaved} format={formatAmount} /> {dict.common.currency}
            </div>
            <div className="mt-space-xs flex items-center gap-space-xs font-label-md text-label-md text-primary truncate">
              <TrendingUp className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {active.length === 1
                  ? dict.goals.heldAcrossOne
                  : t(dict.goals.heldAcrossMany, { count: active.length })}
              </span>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-start justify-between">
            <span className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-outline">
              {dict.goals.totalTarget}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant">
              <Target className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-space-md">
            <div className="font-metric-tabular text-2xl sm:text-metric-tabular font-bold tracking-tight text-on-surface truncate">
              <AnimatedNumber value={totalTarget} format={formatAmount} /> {dict.common.currency}
            </div>
            <div className="mt-space-xs flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant truncate">
              <span className="font-semibold text-primary">
                <AnimatedNumber value={savedPct} format={(v) => v.toFixed(1)} />%
              </span>
              <span className="truncate">{dict.goals.savedAcrossActive}</span>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-start justify-between">
            <span className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-outline">
              {dict.goals.remainingToSave}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant">
              <Flag className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-space-md">
            <div className="font-metric-tabular text-2xl sm:text-metric-tabular font-bold tracking-tight text-on-surface truncate">
              <AnimatedNumber value={totalRemaining} format={formatAmount} /> {dict.common.currency}
            </div>
            <div className="mt-space-xs font-label-md text-label-md text-outline truncate">
              {t(dict.goals.statsSummary, {
                achieved: counts.achieved,
                completed: counts.completed,
              })}
            </div>
          </div>
        </StaggerItem>
      </StaggerContainer>

      {/* Filters */}
      <section className="mb-space-lg flex flex-col items-stretch justify-between gap-space-sm rounded-xl bg-surface-container-lowest p-space-md shadow-sm lg:flex-row lg:items-center">
        {/* Status pills */}
        <div className="flex w-full sm:w-fit max-w-full overflow-x-auto rounded-lg bg-surface-container-low p-1">
          {tabs.map(([value, label]) => {
            const activeTab = filter === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`relative whitespace-nowrap rounded-md px-3 py-1 text-xs transition-colors ${
                  activeTab
                    ? "font-semibold text-primary"
                    : "font-medium text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {activeTab && (
                  <motion.span
                    layoutId="goals-filter-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-md bg-surface-container-lowest shadow-sm"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-space-xs w-full lg:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:w-64 min-w-[180px]">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.goals.searchPlaceholder}
              aria-label={dict.goals.searchAria}
              className="h-10 w-full rounded-lg bg-surface-container-low ps-9 pe-3 text-xs font-medium text-on-surface outline-none transition-colors placeholder:text-outline hover:bg-surface-container-high focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Sort */}
          <div className="relative flex-1 sm:flex-initial">
            <ArrowUpDown className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label={dict.goals.sortAria}
              className="h-10 w-full appearance-none rounded-lg bg-surface-container-low ps-9 pe-9 text-xs font-medium text-on-surface outline-none transition-colors hover:bg-surface-container-high"
            >
              {(Object.keys(sortLabels) as Sort[]).map((s) => (
                <option key={s} value={s}>
                  {t(dict.goals.sortPrefix, { label: sortLabels[s] })}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          </div>
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="mb-space-md flex items-center gap-2 rounded-lg bg-error-container/40 px-space-md py-space-sm text-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="font-body-sm text-body-sm font-medium">{actionError}</span>
        </div>
      )}

      {/* Content */}
      {loading && !goals ? (
        <div className="grid grid-cols-1 gap-space-lg lg:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl bg-surface-container-lowest" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-xl bg-surface-container-lowest px-space-md py-20 text-center shadow-sm">
          <div className="mb-space-md flex h-16 w-16 items-center justify-center rounded-full bg-error-container text-error">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h3 className="mb-space-xs font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
            {dict.goals.loadErrorTitle}
          </h3>
          <p className="mb-space-lg max-w-md font-body-md text-body-md text-on-surface-variant">
            {error}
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
      ) : all.length === 0 ? (
        <div className="relative flex min-h-[420px] w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-surface-container-lowest p-space-xl shadow-sm">
          <div className="pointer-events-none absolute -end-24 -top-24 h-96 w-96 rounded-full bg-surface-container-low opacity-60" />
          <div className="pointer-events-none absolute -bottom-24 -start-24 h-80 w-80 rounded-full bg-secondary-container/20 opacity-40" />
          <div className="relative z-10 mx-auto flex max-w-lg flex-col items-center text-center">
            <div className="relative mb-space-lg flex items-center justify-center">
              <div className="absolute h-36 w-36 rounded-full bg-surface-container-low" />
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-secondary-container/50 text-primary shadow-sm">
                <Flag className="h-14 w-14" />
              </div>
            </div>
            <h2 className="mb-space-xs font-headline-lg text-headline-lg font-bold tracking-tight text-on-surface">
              {dict.goals.emptyTitle}
            </h2>
            <p className="mx-auto mb-space-xl max-w-md font-body-lg text-body-lg text-on-surface-variant">
              {dict.goals.emptyBody}
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="group inline-flex items-center justify-center gap-space-sm rounded-lg bg-primary px-space-xl py-3.5 font-label-lg text-label-lg font-semibold text-on-primary shadow-md transition-all hover:bg-primary-container"
            >
              <Flag className="h-5 w-5 transition-transform group-hover:scale-110" />
              <span>{dict.goals.createFirstGoal}</span>
            </button>
          </div>
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl bg-surface-container-lowest px-space-md py-16 text-center shadow-sm">
          <h3 className="mb-space-xs font-headline-sm text-headline-sm font-semibold text-on-surface">
            {dict.goals.noMatchingTitle}
          </h3>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setQuery("");
            }}
            className="font-label-lg text-label-lg text-primary hover:underline"
          >
            {dict.goals.clearFilters}
          </button>
        </div>
      ) : (
        <section
          className={`mb-space-xl grid grid-cols-1 gap-space-lg transition-opacity lg:grid-cols-2 xl:grid-cols-3 ${
            loading ? "opacity-60" : ""
          }`}
        >
          <AnimatePresence mode="popLayout">
            {visible.map((g) => (
              <GoalCard
                key={g.id}
                goal={g}
                busy={busyId === g.id}
                onAdd={(goal) => setMoney({ mode: "deposit", goal })}
                onWithdraw={(goal) => setMoney({ mode: "withdraw", goal })}
                onEdit={openEdit}
                onHistory={setHistoryGoal}
                onCancel={(goal) => {
                  setConfirmError(null);
                  setCancelTarget(goal);
                }}
                onAchieve={(goal) => {
                  setConfirmError(null);
                  setAchieveTarget(goal);
                }}
                onReactivate={handleReactivate}
                onDelete={(goal) => {
                  setConfirmError(null);
                  setDeleteTarget(goal);
                }}
              />
            ))}
          </AnimatePresence>

          <motion.button
            layout
            type="button"
            onClick={openCreate}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className="flex min-h-[200px] flex-col items-center justify-center gap-space-sm rounded-xl border-2 border-dashed border-outline-variant bg-transparent p-space-lg text-on-surface-variant transition-colors hover:border-primary hover:bg-surface-container-lowest hover:text-primary"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-container">
              <Plus className="h-6 w-6" />
            </div>
            <span className="font-label-lg text-label-lg font-semibold">
              {dict.goals.startNewTarget}
            </span>
          </motion.button>
        </section>
      )}

      {/* Modals */}
      <GoalModal
        open={goalModalOpen}
        goal={editing}
        onClose={() => setGoalModalOpen(false)}
        onSaved={reload}
      />

      <MoneyModal
        open={!!money}
        mode={money?.mode ?? "deposit"}
        goal={money?.goal ?? null}
        onClose={() => setMoney(null)}
        onSaved={reload}
      />

      <HistoryModal goal={historyGoal} onClose={() => setHistoryGoal(null)} />

      <ConfirmDialog
        open={!!cancelTarget}
        title={
          cancelTarget
            ? t(dict.goals.cancelConfirmTitle, { name: cancelTarget.name })
            : ""
        }
        message={
          cancelTarget
            ? t(dict.goals.cancelConfirmMessage, {
                amount: formatAmount(cancelTarget.current_amount),
                currency: dict.common.currency,
              })
            : ""
        }
        confirmLabel={dict.goals.cancelConfirmButton}
        cancelLabel={dict.goals.keepGoal}
        loading={confirming}
        error={confirmError}
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title={
          deleteTarget
            ? t(dict.goals.deleteConfirmTitle, { name: deleteTarget.name })
            : ""
        }
        message={dict.goals.deleteConfirmMessage}
        confirmLabel={dict.goals.deleteConfirmButton}
        cancelLabel={dict.goals.keepGoal}
        loading={confirming}
        error={confirmError}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={!!achieveTarget}
        variant="primary"
        title={
          achieveTarget
            ? t(dict.goals.achieveConfirmTitle, { name: achieveTarget.name })
            : ""
        }
        message={dict.goals.achieveConfirmMessage}
        confirmLabel={dict.goals.achieveConfirmButton}
        cancelLabel={dict.goals.notYet}
        loading={confirming}
        error={confirmError}
        onConfirm={confirmAchieve}
        onCancel={() => setAchieveTarget(null)}
      />
    </div>
  );
}
