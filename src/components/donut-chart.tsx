"use client";

import Link from "next/link";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import CategoryIcon from "./category-icon";
import type { BreakdownItem } from "@/lib/format";
import { formatAmount, formatRupiah } from "@/lib/format";

type Props = {
  total: number;
  items: BreakdownItem[];
  label: string;
  emptyLabel: string;
  month: string;
  type: "EXPENSE" | "INCOME";
};

type LegendEntry = {
  key: string;
  name: string;
  colorHex: string;
  percent: number;
};

function formatPercentId(percent: number): string {
  const rounded = Math.round(percent * 100) / 100;
  return `${rounded.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
}

function formatCompactCenter(value: number, isIncome: boolean): string {
  if (value <= 0) return "0";
  const prefix = isIncome ? "+" : "";
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `${prefix}${jt.toLocaleString("id-ID", { maximumFractionDigits: 2 })} juta`;
  }
  return `${prefix}${formatAmount(value)}`;
}

function buildLegendEntries(items: BreakdownItem[]): LegendEntry[] {
  if (items.length <= 5) {
    return items.map((item) => ({
      key: String(item.categoryId),
      name: item.categoryName,
      colorHex: item.colorHex,
      percent: item.percent,
    }));
  }

  const top = items.slice(0, 4).map((item) => ({
    key: String(item.categoryId),
    name: item.categoryName,
    colorHex: item.colorHex,
    percent: item.percent,
  }));
  const restPercent = items.slice(4).reduce((sum, item) => sum + item.percent, 0);
  const restColor = items[4]?.colorHex ?? "var(--color-line)";

  return [
    ...top,
    {
      key: "lainnya",
      name: "Lainnya",
      colorHex: restColor,
      percent: restPercent,
    },
  ];
}

function detailHref(month: string, type: "EXPENSE" | "INCOME", categoryId: number) {
  return `/grafik/kategori?month=${month}&type=${type}&categoryId=${categoryId}`;
}

export default function DonutChart({ total, items, label, emptyLabel, month, type }: Props) {
  const isIncome = label === "Pemasukan";
  const tone = isIncome ? "var(--color-income)" : "var(--color-expense)";
  const ring = isIncome ? "border-income/20" : "border-expense/20";
  const legendEntries = buildLegendEntries(items);

  return (
    <div className="-mx-4 bg-surface md:mx-0 md:rounded-xl md:border md:border-line md:p-5">
      {/* Donut + Legend */}
      <div className="grid grid-cols-[minmax(0,148px)_minmax(0,1fr)] items-center gap-4 px-4 py-5 md:grid-cols-[240px_minmax(0,1fr)] md:gap-6 md:p-0">
        <div className="mx-auto w-full max-w-[148px] md:max-w-[240px]">
          <div className="relative mx-auto aspect-square w-full">
            {items.length === 0 ? (
              <div
                className={`h-full w-full rounded-full border-[22px] ${ring} bg-app-bg md:border-[28px]`}
              />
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
                    outerRadius="90%"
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
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center md:px-4">
              <span className="text-[13px] font-semibold leading-tight tracking-tight tabular-nums text-ink md:hidden">
                {formatCompactCenter(total, isIncome)}
              </span>
              <span
                className="hidden text-[22px] font-bold leading-tight tracking-tight tabular-nums text-ink md:inline"
                style={{ color: total > 0 ? tone : undefined }}
              >
                {formatRupiah(total)}
              </span>
            </div>
          </div>
        </div>

        <div className="min-w-0 self-center">
          <p className="mb-3 hidden text-sm font-semibold text-ink md:block">
            Persentase
          </p>

          {items.length === 0 ? (
            <p className="rounded-lg bg-app-bg px-3 py-4 text-center text-xs text-muted">
              {emptyLabel}
            </p>
          ) : (
            <>
              {/* Mobile Legend (ring dots, top 4 + Lainnya) */}
              <ul className="space-y-2.5 md:hidden">
                {legendEntries.map((entry) => {
                  const isLink = entry.key !== "lainnya";
                  const content = (
                    <>
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border-[3px]"
                        style={{ borderColor: entry.colorHex }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate text-xs font-medium text-ink">
                        {entry.name}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-ink">
                        {formatPercentId(entry.percent)}
                      </span>
                    </>
                  );
                  return (
                    <li key={entry.key}>
                      {isLink ? (
                        <Link
                          href={detailHref(month, type, Number(entry.key))}
                          className="flex items-center gap-2 rounded-md -mx-1 px-1 py-0.5 transition-colors hover:bg-app-bg"
                        >
                          {content}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-2">{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>

              {/* Desktop Legend */}
              <ul className="hidden space-y-2.5 md:block">
                {items.map((item) => (
                  <li key={item.categoryId}>
                    <Link
                      href={detailHref(month, type, item.categoryId)}
                      className="flex items-center gap-2 rounded-md -mx-1 px-1 py-0.5 transition-colors hover:bg-app-bg"
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: item.colorHex }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                        {item.categoryName}
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-muted">
                        {item.percent.toFixed(0)}%
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      {/* Category Breakdown List */}
      <div className="border-t border-line-soft md:mt-5 md:pt-4">
        <div className="mb-3 hidden items-center justify-between gap-3 md:flex">
          <h2 className="text-sm font-semibold text-ink">Total per kategori</h2>
          <span className="text-[11px] text-muted">{label.toLowerCase()} bulan ini</span>
        </div>

        {items.length === 0 ? (
          <p className="mx-4 my-4 rounded-lg bg-app-bg px-3 py-4 text-center text-xs text-muted md:mx-0 md:my-0">
            {emptyLabel}
          </p>
        ) : (
          <>
            {/* Mobile List matching reference layout */}
            <ul className="divide-y divide-line-soft md:hidden">
              {items.map((item) => (
                <li key={item.categoryId}>
                  <Link
                    href={detailHref(month, type, item.categoryId)}
                    className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-app-bg/60 active:bg-app-bg"
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: `${item.colorHex}1A`,
                        color: item.colorHex,
                      }}
                      aria-hidden="true"
                    >
                      <CategoryIcon name={item.iconName} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-sm font-medium text-ink">
                          {item.categoryName}
                        </p>
                        <span className="shrink-0 text-sm font-medium tabular-nums text-ink">
                          {formatAmount(item.amount)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div
                          className="h-2 shrink-0 rounded-full"
                          style={{
                            width: `${Math.min(Math.max(item.percent, 4), 80)}%`,
                            backgroundColor: item.colorHex,
                          }}
                        />
                        <span className="shrink-0 text-[11px] tabular-nums text-muted">
                          {formatPercentId(item.percent)}
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            {/* Desktop List */}
            <ul className="hidden space-y-2 md:block">
              {items.map((item) => (
                <li key={item.categoryId}>
                  <Link
                    href={detailHref(month, type, item.categoryId)}
                    className="flex items-start gap-3 rounded-lg p-2 -m-2 transition-colors hover:bg-app-bg"
                  >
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
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
