"use client";

import { useState } from "react";
import { motion } from "motion/react";

import { EASE_OUT } from "@/components/motion/primitives";
import { useLanguage } from "@/context/language-context";
import { formatAmount, fullMonthName, shortMonthLabel } from "@/lib/format";
import type { YearlyMonth } from "@/types/finance";

const X0 = 64; // left edge of the plot
const X1 = 636; // right edge
const TOP = 16;
const BASE = 196; // baseline (value 0)
const PLOT_H = BASE - TOP;
const BAR_W = 14;

/** Rounds a value up to 1 / 2 / 5 x 10^n so the Y axis has clean labels. */
function niceMax(v: number): number {
  if (v <= 0) return 1000;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * exp;
}

type CashflowChartProps = {
  months: YearlyMonth[];
  /** 1-12: the month that is highlighted */
  activeMonth: number | null;
};

export function CashflowChart({ months, activeMonth }: CashflowChartProps) {
  const { locale, dict } = useLanguage();
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const maxValue = Math.max(0, ...months.flatMap((m) => [m.income, m.expenses]));
  const top = niceMax(maxValue);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => top * r);
  const groupW = (X1 - X0) / 12;
  const h = (v: number) => (v > 0 ? Math.max(2, (v / top) * PLOT_H) : 0);

  const hovered = hoveredMonth !== null ? months.find((m) => m.month === hoveredMonth) : null;

  return (
    <div className="relative h-full w-full">
      {hovered && (
        <div className="pointer-events-none absolute end-2 top-0 z-10 flex items-center gap-3 rounded-lg border border-outline-variant/25 bg-surface-container-lowest/95 px-2.5 py-1 text-[11px] shadow-sm backdrop-blur-xs">
          <span className="font-semibold text-on-surface">
            {fullMonthName(hovered.month, locale)}
          </span>
          <span className="font-metric-tabular tabular-nums text-primary">
            <span dir="ltr">+{formatAmount(hovered.income)}</span> {dict.common.currency}
          </span>
          <span className="font-metric-tabular tabular-nums text-error">
            <span dir="ltr">-{formatAmount(hovered.expenses)}</span> {dict.common.currency}
          </span>
        </div>
      )}

      <div dir="ltr" className="h-full w-full">
        <svg
          viewBox="0 0 640 224"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={dict.dashboard.chartAriaLabel}
        >
        {/* grid + y labels */}
        {ticks.map((t, i) => {
          const y = BASE - (t / top) * PLOT_H;
          return (
            <g key={i}>
              <line
                x1={X0}
                x2={X1}
                y1={y}
                y2={y}
                className="stroke-outline-variant"
                strokeWidth={i === 0 ? 1.5 : 1}
                strokeDasharray={i === 0 ? undefined : "4 4"}
              />
              <text x={X0 - 8} y={y + 3} textAnchor="end" className="fill-outline text-[10px]">
                {formatAmount(t)}
              </text>
            </g>
          );
        })}

        {/* bars */}
        {months.map((m, i) => {
          const cx = X0 + groupW * i + groupW / 2;
          const incomeH = h(m.income);
          const expenseH = h(m.expenses);
          const active = m.month === activeMonth;
          const isDimmed = hoveredMonth !== null && hoveredMonth !== m.month;
          const monthTitle = fullMonthName(m.month, locale);
          const shortLabel = shortMonthLabel(m.month, locale);

          return (
            <g
              key={m.month}
              onMouseEnter={() => setHoveredMonth(m.month)}
              onMouseLeave={() => setHoveredMonth(null)}
              className="cursor-pointer transition-opacity duration-150"
              style={{ opacity: isDimmed ? 0.45 : 1 }}
            >
              {/* Invisible hit target for easy column hovering */}
              <rect
                x={X0 + groupW * i}
                y={TOP}
                width={groupW}
                height={BASE - TOP + 24}
                fill="transparent"
              />
              <motion.rect
                x={cx - BAR_W - 1}
                width={BAR_W}
                rx={3}
                initial={{ y: BASE, height: 0 }}
                animate={{ y: BASE - incomeH, height: incomeH }}
                transition={{
                  duration: 0.45,
                  delay: i * 0.025,
                  ease: EASE_OUT,
                }}
                className="fill-primary"
              >
                <title>{`${monthTitle} — ${dict.dashboard.chartTooltipIncome}: ${formatAmount(m.income)} ${dict.common.currency}`}</title>
              </motion.rect>
              <motion.rect
                x={cx + 1}
                width={BAR_W}
                rx={3}
                initial={{ y: BASE, height: 0 }}
                animate={{ y: BASE - expenseH, height: expenseH }}
                transition={{
                  duration: 0.45,
                  delay: i * 0.025 + 0.04,
                  ease: EASE_OUT,
                }}
                className="fill-error"
              >
                <title>{`${monthTitle} — ${dict.dashboard.chartTooltipExpenses}: ${formatAmount(m.expenses)} ${dict.common.currency}`}</title>
              </motion.rect>
              <text
                x={cx}
                y={BASE + 18}
                textAnchor="middle"
                className={`text-[11px] transition-colors ${
                  active || hoveredMonth === m.month ? "fill-primary font-bold" : "fill-outline"
                }`}
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
        </svg>
      </div>
    </div>
  );
}
