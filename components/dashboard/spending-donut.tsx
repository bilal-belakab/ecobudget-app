"use client";

import { useState } from "react";
import { motion } from "motion/react";

import { EASE_OUT } from "@/components/motion/primitives";
import { useLanguage } from "@/context/language-context";
import { formatAmount } from "@/lib/format";

export type DonutSlice = { name: string; amount: number; color: string };

const R = 60;
const C = 2 * Math.PI * R; // circumference
const GAP = 2;

type SpendingDonutProps = {
  slices: DonutSlice[];
  total: number;
};

export function SpendingDonut({ slices, total }: SpendingDonutProps) {
  const { dict } = useLanguage();
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const sum = slices.reduce((s, x) => s + x.amount, 0);
  const hoveredSlice = hoveredName ? slices.find((s) => s.name === hoveredName) : null;
  let offset = 0;

  return (
    <div className="relative h-48 w-48">
      <svg
        className="h-full w-full -rotate-90"
        viewBox="0 0 160 160"
        role="img"
        aria-label={dict.dashboard.spendingByCategory}
      >
        {/* track */}
        <circle cx="80" cy="80" r={R} fill="none" strokeWidth={18} className="stroke-surface-container" />
        {sum > 0 &&
          slices.map((s, idx) => {
            const len = (s.amount / sum) * C;
            const dash = Math.max(0, len - (slices.length > 1 ? GAP : 0));
            const currentOffset = offset;
            offset += len;

            const isHovered = hoveredName === s.name;
            const isDimmed = hoveredName !== null && !isHovered;

            return (
              <motion.circle
                key={s.name}
                cx="80"
                cy="80"
                r={R}
                fill="none"
                stroke={s.color}
                initial={{ strokeDasharray: `0 ${C}`, strokeDashoffset: -currentOffset, strokeWidth: 18, opacity: 1 }}
                animate={{
                  strokeDasharray: `${dash} ${C}`,
                  strokeDashoffset: -currentOffset,
                  strokeWidth: isHovered ? 21 : 18,
                  opacity: isDimmed ? 0.45 : 1,
                }}
                transition={{
                  strokeDasharray: { duration: 0.55, delay: idx * 0.05, ease: EASE_OUT },
                  strokeDashoffset: { duration: 0.55, delay: idx * 0.05, ease: EASE_OUT },
                  strokeWidth: { duration: 0.16, ease: "easeOut" },
                  opacity: { duration: 0.16, ease: "easeOut" },
                }}
                onMouseEnter={() => setHoveredName(s.name)}
                onMouseLeave={() => setHoveredName(null)}
                className="cursor-pointer"
              >
                <title>{`${s.name}: ${formatAmount(s.amount)} ${dict.common.currency}`}</title>
              </motion.circle>
            );
          })}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
        <span className="max-w-full truncate text-[11px] font-semibold uppercase tracking-wider text-outline">
          {hoveredSlice ? hoveredSlice.name : dict.dashboard.totalSpent}
        </span>
        <span className="font-headline-sm text-headline-sm font-bold leading-tight tracking-tight text-on-surface">
          {formatAmount(hoveredSlice ? hoveredSlice.amount : total)} {dict.common.currency}
        </span>
        <span className="font-label-sm text-label-sm font-medium text-primary">
          {hoveredSlice && sum > 0
            ? `${((hoveredSlice.amount / sum) * 100).toFixed(1)}%`
            : dict.dashboard.thisMonth}
        </span>
      </div>
    </div>
  );
}
