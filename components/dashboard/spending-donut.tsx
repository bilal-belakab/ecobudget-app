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
  const sum = slices.reduce((s, x) => s + x.amount, 0);
  let offset = 0;

  return (
    <div className="relative h-48 w-48">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160" role="img" aria-label="Spending by category">
        {/* track */}
        <circle cx="80" cy="80" r={R} fill="none" strokeWidth={18} className="stroke-surface-container" />
        {sum > 0 &&
          slices.map((s) => {
            const len = (s.amount / sum) * C;
            const dash = Math.max(0, len - (slices.length > 1 ? GAP : 0));
            const el = (
              <circle
                key={s.name}
                cx="80"
                cy="80"
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth={18}
                strokeDasharray={`${dash} ${C}`}
                strokeDashoffset={-offset}
                className="transition-all duration-300"
              >
                <title>{`${s.name}: ${formatAmount(s.amount)} DZD`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-outline">
          Total spent
        </span>
        <span className="font-headline-sm text-headline-sm font-bold leading-tight tracking-tight text-on-surface">
          {formatAmount(total)} DZD
        </span>
        <span className="font-label-sm text-label-sm font-medium text-primary">This Month</span>
      </div>
    </div>
  );
}