"use client";

import { ArrowLeft, Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MonthlySummary } from "@/lib/ecash";
import { formatAmount } from "@/lib/format";
import { formatMonthShortName, monthYear } from "@/lib/month";

type Props = {
  months: MonthlySummary[];
  currentYear: number;
};

type YearFilter = "all" | number;

const MIN_PAST_YEARS_SHOWN = 5;

export default function StatistikView({ months, currentYear }: Props) {
  const [selectedYear, setSelectedYear] = useState<YearFilter>("all");
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const availableYears = useMemo(() => {
    let minYear = currentYear - MIN_PAST_YEARS_SHOWN;
    let maxYear = currentYear;

    for (const item of months) {
      const y = monthYear(item.month);
      if (y < minYear) minYear = y;
      if (y > maxYear) maxYear = y;
    }

    const years: number[] = [];
    for (let y = maxYear; y >= minYear; y -= 1) {
      years.push(y);
    }
    return years;
  }, [months, currentYear]);

  const filteredMonths = useMemo(() => {
    if (selectedYear === "all") return months;
    return months.filter((item) => monthYear(item.month) === selectedYear);
  }, [months, selectedYear]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const item of filteredMonths) {
      income += item.income;
      expense += item.expense;
    }
    return { income, expense, balance: income - expense };
  }, [filteredMonths]);

  const groupedByYear = useMemo(() => {
    const map = new Map<number, MonthlySummary[]>();
    for (const item of filteredMonths) {
      const y = monthYear(item.month);
      const list = map.get(y);
      if (list) list.push(item);
      else map.set(y, [item]);
    }
    return [...map.entries()].sort((a, b) => b[0] - a[0]);
  }, [filteredMonths]);

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  function handleSelectYear(value: YearFilter) {
    setSelectedYear(value);
    setMenuOpen(false);
  }

  return (
    <div className="-mx-4 -mt-6 md:mx-0 md:mt-0 md:overflow-hidden md:rounded-2xl md:border md:border-line-soft">
      <header className="bg-brand px-4 pb-5 pt-3.5 text-ink">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/laporan"
            aria-label="Kembali ke Laporan"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink transition-colors duration-150 hover:bg-surface/35"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>

          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-surface/35"
            >
              <span>{selectedYear === "all" ? "Semua" : selectedYear}</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-150 ${
                  menuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {menuOpen && (
              <ul
                role="listbox"
                aria-label="Filter tahun"
                className="absolute right-0 z-30 mt-1.5 max-h-56 w-32 overflow-y-auto overscroll-contain rounded-xl border border-line-soft bg-surface py-1 shadow-lg"
              >
                <li>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedYear === "all"}
                    onClick={() => handleSelectYear("all")}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors ${
                      selectedYear === "all"
                        ? "bg-brand-soft/60 font-semibold text-ink"
                        : "text-ink hover:bg-brand-soft/30"
                    }`}
                  >
                    <span>Semua</span>
                    {selectedYear === "all" && (
                      <Check className="h-3.5 w-3.5 text-brand-strong" aria-hidden="true" />
                    )}
                  </button>
                </li>

                {availableYears.map((year) => {
                  const isSelected = selectedYear === year;
                  return (
                    <li key={year}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelectYear(year)}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm tabular-nums transition-colors ${
                          isSelected
                            ? "bg-brand-soft/60 font-semibold text-ink"
                            : "text-ink hover:bg-brand-soft/30"
                        }`}
                      >
                        <span>{year}</span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 text-brand-strong" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-1 text-center">
          <p className="text-xs font-medium text-ink/80">Saldo total</p>
          <p className="mt-0.5 text-3xl font-bold tracking-tight tabular-nums text-ink">
            {formatAmount(summary.balance)}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 items-center">
          <div className="border-r border-ink/20 px-2 text-center">
            <p className="text-xs font-medium text-ink/80">Pengeluaran</p>
            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-ink">
              {formatAmount(summary.expense)}
            </p>
          </div>
          <div className="px-2 text-center">
            <p className="text-xs font-medium text-ink/80">Pemasukan</p>
            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-ink">
              {formatAmount(summary.income)}
            </p>
          </div>
        </div>
      </header>

      <div className="bg-surface">
        <div className="grid grid-cols-[3.5rem_1fr_1fr_1fr] items-center gap-2 border-b border-line-soft px-4 py-2.5 text-xs font-medium text-muted">
          <span>Bulan</span>
          <span>Pengeluaran</span>
          <span>Pemasukan</span>
          <span className="text-right">Saldo</span>
        </div>

        {groupedByYear.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted">
            {selectedYear === "all"
              ? "Belum ada transaksi tercatat."
              : `Belum ada transaksi pada tahun ${selectedYear}.`}
          </div>
        ) : (
          <div className="divide-y divide-line-soft">
            {groupedByYear.map(([year, items]) => (
              <section key={year}>
                <p className="px-4 pt-3 pb-1 text-xs font-medium tabular-nums text-muted">
                  {year}
                </p>
                <ul className="divide-y divide-line-soft">
                  {items.map((item) => (
                    <li
                      key={item.month}
                      className="grid grid-cols-[3.5rem_1fr_1fr_1fr] items-center gap-2 px-4 py-3.5 text-sm"
                    >
                      <span className="font-medium text-ink">
                        {formatMonthShortName(item.month)}
                      </span>
                      <span className="truncate font-medium tabular-nums text-ink">
                        {formatAmount(item.expense)}
                      </span>
                      <span className="truncate font-medium tabular-nums text-ink">
                        {formatAmount(item.income)}
                      </span>
                      <span className="truncate text-right font-medium tabular-nums text-ink">
                        {formatAmount(item.balance)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
