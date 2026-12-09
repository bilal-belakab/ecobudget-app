"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";

import { EASE_OUT } from "@/components/motion/primitives";
import { CategoryIcon } from "@/components/transactions/category-icon";
import { useLanguage } from "@/context/language-context";
import { formatAmount, formatDateTime, resolveCategoryMeta } from "@/lib/format";
import type { Transaction } from "@/types/finance";

export type SortKey = "date" | "amount";
export type SortDir = "asc" | "desc";

type TransactionsTableProps = {
  rows: Transaction[];
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  onEdit: (t: Transaction) => void;
  onDelete: (t: Transaction) => void;
  editingId: string | null;
  /** past month: hide edit / delete */
  readOnly?: boolean;
};

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />;
  return dir === "desc" ? (
    <ArrowDown className="h-3.5 w-3.5 text-primary" />
  ) : (
    <ArrowUp className="h-3.5 w-3.5 text-primary" />
  );
}

export function TransactionsTable({
  rows,
  sortKey,
  sortDir,
  onSort,
  onEdit,
  onDelete,
  editingId,
  readOnly = false,
}: TransactionsTableProps) {
  const { locale, dict, t } = useLanguage();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const visible = rows.slice(start, start + pageSize);

  const firstPage = Math.max(1, Math.min(safePage - 2, totalPages - 4));
  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, i) => firstPage + i
  );

  const fromCount = rows.length === 0 ? 0 : start + 1;
  const toCount = Math.min(start + pageSize, rows.length);

  return (
    <>
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[620px] border-collapse text-start">
          <thead>
            <tr className="select-none bg-surface-container-low font-label-sm text-label-sm uppercase tracking-wider text-outline">
              <th className="px-space-md py-3 font-semibold">
                <button
                  type="button"
                  onClick={() => onSort("date")}
                  className="flex items-center gap-1 uppercase transition-colors hover:text-on-surface"
                >
                  <span>{dict.transactions.colDateTime}</span>
                  <SortIcon active={sortKey === "date"} dir={sortDir} />
                </button>
              </th>
              <th className="px-space-md py-3 font-semibold">{dict.transactions.colName}</th>
              <th className="px-space-md py-3 font-semibold">{dict.transactions.colCategory}</th>
              <th className="px-space-md py-3 text-end font-semibold">
                <button
                  type="button"
                  onClick={() => onSort("amount")}
                  className="ms-auto flex items-center gap-1 uppercase transition-colors hover:text-on-surface"
                >
                  <span>{dict.transactions.colAmount}</span>
                  <SortIcon active={sortKey === "amount"} dir={sortDir} />
                </button>
              </th>
              {!readOnly && (
                <th className="w-24 px-space-md py-3 text-center font-semibold">
                  {dict.transactions.colActions}
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-surface-container-high font-body-sm text-body-sm">
            {visible.map((tx, idx) => {
              const when = formatDateTime(tx.created_at, locale);
              const isExpense = tx.type === "expense";
              const cat = resolveCategoryMeta(tx.category, locale);
              const title = tx.name || tx.description || "—";
              const subtitle = tx.name ? tx.description : null;

              return (
                <motion.tr
                  key={tx.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.025, 0.25), ease: EASE_OUT }}
                  className="transition-colors hover:bg-surface-container-low/70"
                >
                  <td className="whitespace-nowrap px-space-md py-3.5 font-medium text-on-surface-variant">
                    {when.highlight ? (
                      <>
                        <span className="font-semibold text-on-surface">{when.day}</span>
                        {when.time && <>, {when.time}</>}
                      </>
                    ) : (
                      when.day
                    )}
                  </td>

                  <td className="px-space-md py-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${cat.color}1A`, color: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} className="h-5 w-5" />
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate font-semibold text-on-surface">{title}</span>
                        {subtitle && (
                          <span className="truncate text-xs text-outline">{subtitle}</span>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-space-md py-3.5">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
                      style={{ backgroundColor: `${cat.color}1A`, color: cat.color }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-space-md py-3.5 text-end">
                    <div
                      className={`inline-flex items-center gap-1 font-metric-tabular text-sm font-bold tabular-nums ${
                        isExpense ? "text-error" : "text-primary"
                      }`}
                    >
                      {isExpense ? (
                        <ArrowDown className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowUp className="h-3.5 w-3.5" />
                      )}
                      <span>
                        <span dir="ltr">
                          {isExpense ? "-" : "+"}
                          {formatAmount(tx.amount)}
                        </span>{" "}
                        {dict.common.currency}
                      </span>
                    </div>
                  </td>

                  {!readOnly && (
                  <td className="whitespace-nowrap px-space-md py-3.5 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        title={dict.common.edit}
                        aria-label={dict.common.edit}
                        onClick={() => onEdit(tx)}
                        disabled={editingId === tx.id}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
                      >
                        {editingId === tx.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Pencil className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        title={dict.common.delete}
                        aria-label={dict.common.delete}
                        onClick={() => onDelete(tx)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-error-container/30 hover:text-error"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                  )}
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-space-sm bg-surface-container-lowest px-space-md py-space-md sm:flex-row">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-space-sm sm:gap-space-md text-center sm:text-start">
          <span className="font-body-sm text-body-sm text-outline">
            {t(dict.transactions.showingEntries, {
              from: fromCount,
              to: toCount,
              total: rows.length,
            })}
          </span>
          <div className="flex items-center gap-1">
            <span className="font-label-sm text-label-sm text-outline">
              {dict.transactions.rowsLabel}
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded bg-surface-container-low px-2 py-1 text-xs text-on-surface dark:bg-surface-container dark:text-on-surface focus:outline-none"
            >
              <option value={10}>{t(dict.transactions.perPage, { count: 10 })}</option>
              <option value={25}>{t(dict.transactions.perPage, { count: 25 })}</option>
              <option value={50}>{t(dict.transactions.perPage, { count: 50 })}</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto max-w-full justify-center">
          <button
            type="button"
            onClick={() => setPage(safePage - 1)}
            disabled={safePage === 1}
            aria-label={dict.transactions.previousPage}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
          </button>
          {pageNumbers.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPage(n)}
              className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs transition-colors ${
                n === safePage
                  ? "bg-primary font-semibold text-on-primary shadow-sm"
                  : "font-medium text-on-surface hover:bg-surface-container-high"
              }`}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPage(safePage + 1)}
            disabled={safePage === totalPages}
            aria-label={dict.transactions.nextPage}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:opacity-40"
          >
            <ChevronRight className="h-5 w-5 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </>
  );
}
