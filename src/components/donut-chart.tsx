"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import CategoryIcon from "./category-icon";
import type { BreakdownItem } from "@/lib/format";
import { formatRupiah } from "@/lib/format";

type Props = {
  total: number;
  items: BreakdownItem[];
  label: string;
  emptyLabel: string;
};

export default function DonutChart({ total, items, label, emptyLabel }: Props) {
  const tone = label === "Pemasukan" ? "var(--color-income)" : "var(--color-expense)";
  const ring = label === "Pemasukan" ? "border-income/20" : "border-expense/20";

  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <div className="relative mx-auto h-56 w-56">
        {items.length === 0 ? (
          <div className={`h-full w-full rounded-full border-[28px] ${ring} bg-app-bg`} />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={items}
                dataKey="amount"
                nameKey="categoryName"
                cx="50%"
                cy="50%"
                innerRadius={72}
                outerRadius={100}
                startAngle={90}
                endAngle={-270}
                paddingAngle={items.length > 1 ? 2 : 0}
                stroke="var(--color-surface)"
                strokeWidth={2}
                isAnimationActive={false}
              >
                {items.map((item) => (
                  <Cell key={item.categoryId} fill={item.colorHex} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        )}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span className="text-[11px] font-medium tracking-wide text-muted uppercase">Total {label}</span>
          <span
            className="mt-1.5 text-[22px] font-bold leading-tight tracking-tight tabular-nums text-ink"
            style={{ color: total > 0 ? tone : undefined }}
          >
            {formatRupiah(total)}
          </span>
          {items.length > 0 && (
            <span className="mt-1 text-[11px] text-muted">{items.length} kategori</span>
          )}
        </div>
      </div>

      <div className="mt-6 border-t border-line-soft pt-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">Rincian kategori</h2>
          <span className="text-[11px] text-muted">{label.toLowerCase()} bulan ini</span>
        </div>
        {items.length === 0 ? (
          <p className="rounded-lg bg-app-bg px-3 py-4 text-center text-xs text-muted">
            {emptyLabel}
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.categoryId} className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: `${item.colorHex}1A`,
                    color: item.colorHex,
                  }}
                >
                  <CategoryIcon name={item.iconName} className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-sm font-medium text-ink">
                      {item.categoryName}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-muted">
                      {formatRupiah(item.amount)} <span className="text-muted/70">· {item.percent.toFixed(0)}%</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-sm bg-brand-soft/70">
                    <div
                      className="h-full rounded-sm"
                      style={{ width: `${item.percent}%`, backgroundColor: item.colorHex }}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
