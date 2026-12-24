"use client";

import { useMemo, useState } from "react";
import type { Transaction } from "@/lib/ecash";
import { formatAmount } from "@/lib/format";

type DayPoint = {
  date: string;
  day: number;
  total: number;
  count: number;
};

function getDaysInMonth(month: string): number {
  const [yearStr, monthStr] = month.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr);
  if (!Number.isInteger(year) || !Number.isInteger(monthIndex) || monthIndex < 1 || monthIndex > 12) {
    return 30;
  }
  return new Date(year, monthIndex, 0).getDate();
}

function shortDateLabel(month: string, day: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1, day);
  if (Number.isNaN(d.getTime())) return String(day);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

function formatCompact(value: number): string {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    const digits = jt >= 10 ? 0 : 1;
    return `${jt.toLocaleString("id-ID", { maximumFractionDigits: digits })} jt`;
  }
  if (value >= 1000) {
    const rb = value / 1000;
    const digits = rb >= 100 ? 0 : 1;
    return `${rb.toLocaleString("id-ID", { maximumFractionDigits: digits })} rb`;
  }
  return formatAmount(value);
}

export default function CategoryDailyChart({
  month,
  transactions,
  colorHex = "#0EA5E9",
}: {
  month: string;
  transactions: Transaction[];
  colorHex?: string;
}) {
  const days = useMemo<DayPoint[]>(() => {
    const totalDays = getDaysInMonth(month);
    const map = new Map<string, { total: number; count: number }>();

    for (const tx of transactions) {
      if (!tx.date.startsWith(`${month}-`)) continue;
      const current = map.get(tx.date) ?? { total: 0, count: 0 };
      current.total += tx.amount;
      current.count += 1;
      map.set(tx.date, current);
    }

    return Array.from({ length: totalDays }, (_, idx) => {
      const day = idx + 1;
      const date = `${month}-${String(day).padStart(2, "0")}`;
      const hit = map.get(date);
      return { date, day, total: hit?.total ?? 0, count: hit?.count ?? 0 };
    });
  }, [month, transactions]);

  const [activeDay, setActiveDay] = useState<number | null>(null);

  const maxTotal = useMemo(() => Math.max(...days.map((d) => d.total), 0), [days]);
  const hasData = maxTotal > 0;
  // Nice-ish ceiling so the top label isn't awkward.
  const yMax = useMemo(() => {
    if (maxTotal <= 0) return 100000;
    const magnitude = Math.pow(10, Math.floor(Math.log10(maxTotal)));
    const step = magnitude / 2;
    return Math.ceil(maxTotal / step) * step;
  }, [maxTotal]);
  const yMid = yMax / 2;

  const activePoint = useMemo(() => {
    if (activeDay === null) return null;
    return days.find((d) => d.day === activeDay) ?? null;
  }, [activeDay, days]);

  const width = 640;
  const height = 220;
  const padLeft = 52;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = days.map((d, i) => {
    const x = days.length > 1 ? padLeft + (i / (days.length - 1)) * plotW : padLeft + plotW / 2;
    const ratio = yMax > 0 ? d.total / yMax : 0;
    const y = padTop + (1 - ratio) * plotH;
    return { ...d, x, y };
  });

  const linePoints = coords.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPoints = [
    `${coords[0]?.x ?? padLeft},${padTop + plotH}`,
    ...coords.map((p) => `${p.x},${p.y}`),
    `${coords[coords.length - 1]?.x ?? padLeft + plotW},${padTop + plotH}`,
  ].join(" ");

  const tickDays = useMemo(() => {
    const last = days.length;
    const candidates = [1, 5, 10, 15, 20, 25, last];
    return Array.from(new Set(candidates.filter((d) => d >= 1 && d <= last))).sort((a, b) => a - b);
  }, [days.length]);

  const yTicks = [
    { value: yMax, y: padTop },
    { value: yMid, y: padTop + plotH / 2 },
    { value: 0, y: padTop + plotH },
  ];

  return (
    <div>
      {/* Readout (fixed height to avoid layout jump) */}
      <div className="mb-2 flex h-7 items-center justify-between gap-3 text-xs">
        {activePoint ? (
          <>
            <span className="min-w-0 truncate text-muted">
              <span className="font-medium text-ink">{shortDateLabel(month, activePoint.day)}</span>
              <span className="text-muted"> · {activePoint.count} transaksi</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-ink">
              Rp {formatAmount(activePoint.total)}
            </span>
          </>
        ) : (
          <span className="text-muted">Ketuk titik pada grafik untuk lihat nominal per hari.</span>
        )}
      </div>

      <div className="rounded-lg bg-app-bg/60 px-2 py-2 md:px-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-52 w-full select-none md:h-56"
          role="img"
          aria-label={`Grafik pengeluaran harian bulan ${month}`}
          onMouseLeave={() => setActiveDay(null)}
        >
          <defs>
            <linearGradient id="catAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colorHex} stopOpacity="0.28" />
              <stop offset="100%" stopColor={colorHex} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal grid */}
          {yTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke="var(--color-line-soft)"
                strokeWidth="1"
                strokeDasharray={tick.value === 0 ? undefined : "4 4"}
              />
              <text
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-muted text-[10px] tabular-nums"
              >
                {formatCompact(tick.value)}
              </text>
            </g>
          ))}

          {/* Area + line */}
          {hasData && (
            <>
              <polygon points={areaPoints} fill="url(#catAreaFill)" />
              <polyline
                points={linePoints}
                fill="none"
                stroke={colorHex}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Baseline when no data */}
          {!hasData && (
            <line
              x1={padLeft}
              y1={padTop + plotH}
              x2={width - padRight}
              y2={padTop + plotH}
              stroke={colorHex}
              strokeWidth="2"
              strokeOpacity="0.35"
              strokeLinecap="round"
            />
          )}

          {/* X labels */}
          {tickDays.map((dayNum) => {
            const p = coords[dayNum - 1];
            if (!p) return null;
            return (
              <text
                key={`x-${dayNum}`}
                x={p.x}
                y={height - 6}
                textAnchor="middle"
                className="fill-muted text-[10px] tabular-nums"
              >
                {dayNum}
              </text>
            );
          })}

          {/* Active vertical guide */}
          {activePoint && (() => {
            const p = coords[activePoint.day - 1];
            if (!p) return null;
            return (
              <line
                x1={p.x}
                y1={padTop}
                x2={p.x}
                y2={padTop + plotH}
                stroke={colorHex}
                strokeWidth="1"
                strokeOpacity="0.35"
                strokeDasharray="4 4"
              />
            );
          })()}

          {/* Points + hit targets */}
          {coords.map((p) => {
            const isActive = activeDay === p.day;
            const showDot = p.total > 0 || isActive;
            const slotW = plotW / Math.max(days.length, 1);
            return (
              <g key={p.date}>
                {showDot && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isActive ? 5 : 3.5}
                    fill={isActive ? colorHex : "var(--color-surface)"}
                    stroke={colorHex}
                    strokeWidth="2"
                  />
                )}
                {/* invisible hit area */}
                <rect
                  x={p.x - slotW / 2}
                  y={padTop}
                  width={Math.max(slotW, 8)}
                  height={plotH + padBottom}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveDay(p.day)}
                  onFocus={() => setActiveDay(p.day)}
                  onClick={() => setActiveDay((prev) => (prev === p.day ? null : p.day))}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
