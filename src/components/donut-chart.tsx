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
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="grid grid-cols-[minmax(0,136px)_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[240px_minmax(0,1fr)] sm:gap-6">
        <div className="mx-auto w-full max-w-[136px] sm:max-w-[240px]">
          <div className="relative mx-auto aspect-square w-full">
            {items.length === 0 ? (
              <div className={`h-full w-full rounded-full border-[22px] ${ring} bg-app-bg sm:border-[28px]`} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={items}
                    dataKey="amount"
                    nameKey="categoryName"
                    cx="50%"
                    cy="50%"
                    innerRadius="62%"
                    outerRadius="88%"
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
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center sm:px-4">
              <span
                className="mt-1 text-[13px] font-bold leading-tight tracking-tight tabular-nums text-ink sm:mt-1.5 sm:text-[22px]"
                style={{ color: total > 0 ? tone : undefined }}
              >
                {formatRupiah(total)}
              </span>
            </div>
          </div>
        </div>

        <div className="min-w-0 self-center">
          <p className="mb-2 text-[11px] font-semibold text-ink sm:mb-3 sm:text-sm">
            Persentase
          </p>

          {items.length === 0 ? (
            <p className="rounded-lg bg-app-bg px-3 py-4 text-center text-[11px] text-muted sm:text-xs">
              {emptyLabel}
            </p>
          ) : (
            <ul className="space-y-2 sm:space-y-2.5">
              {items.map((item) => (
                <li key={item.categoryId} className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full sm:h-3 sm:w-3"
                    style={{ backgroundColor: item.colorHex }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-ink sm:text-sm">
                    {item.categoryName}
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold tabular-nums text-muted sm:text-sm">
                    {item.percent.toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-5 border-t border-line-soft pt-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">Total per kategori</h2>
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
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: `${item.colorHex}1A`,
                    color: item.colorHex,
                  }}
                  aria-hidden="true"
                >
                  <CategoryIcon name={item.iconName} className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {item.categoryName}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-muted">
                        {formatRupiah(item.amount)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-app-bg px-2 py-1 text-xs font-semibold tabular-nums text-ink">
                      {item.percent.toFixed(0)}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-brand-soft/70">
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
