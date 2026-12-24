"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { AllTimeTotals, MonthlySummary } from "@/lib/ecash";
import { formatAmount, formatRupiah } from "@/lib/format";
import { formatMonthShortName } from "@/lib/month";

type LaporanTab = "analisis" | "rekening";

type Props = {
  currentMonthSummary: MonthlySummary;
  totals: AllTimeTotals;
};

export default function LaporanView({ currentMonthSummary, totals }: Props) {
  const [activeTab, setActiveTab] = useState<LaporanTab>("analisis");

  const shortMonth = formatMonthShortName(currentMonthSummary.month);
  const budget = 0;
  const remaining = budget - currentMonthSummary.expense;
  const hasBudget = budget > 0;
  const usedPercent = hasBudget
    ? Math.min(100, Math.round((currentMonthSummary.expense / budget) * 100))
    : 0;

  return (
    <div>
      <header className="-mx-4 -mt-6 mb-4 bg-brand px-4 py-3.5 md:mx-0 md:mt-0 md:rounded-xl">
        <div
          role="tablist"
          aria-label="Menu laporan"
          className="mx-auto grid max-w-[260px] grid-cols-2 overflow-hidden rounded-lg border border-ink/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "analisis"}
            onClick={() => setActiveTab("analisis")}
            className={`px-4 py-1.5 text-sm font-semibold transition-colors duration-150 ${
              activeTab === "analisis"
                ? "bg-ink text-white"
                : "bg-transparent text-ink hover:bg-surface/25"
            }`}
          >
            Analisis
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "rekening"}
            onClick={() => setActiveTab("rekening")}
            className={`px-4 py-1.5 text-sm font-semibold transition-colors duration-150 ${
              activeTab === "rekening"
                ? "bg-ink text-white"
                : "bg-transparent text-ink hover:bg-surface/25"
            }`}
          >
            Rekening
          </button>
        </div>
      </header>

      {activeTab === "analisis" ? (
        <div className="space-y-4">
          <Link
            href="/laporan/statistik"
            prefetch={true}
            className="block rounded-xl border border-line-soft bg-surface p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors duration-150 hover:border-line hover:bg-brand-soft/20 active:bg-brand-soft/35"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-ink">
                Statistik Bulanan - {shortMonth}
              </h2>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">Pengeluaran</p>
                <p className="mt-1 truncate text-[15px] font-semibold tabular-nums text-ink">
                  {formatAmount(currentMonthSummary.expense)}
                </p>
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">Pemasukan</p>
                <p className="mt-1 truncate text-[15px] font-semibold tabular-nums text-ink">
                  {formatAmount(currentMonthSummary.income)}
                </p>
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">Saldo</p>
                <p className="mt-1 truncate text-[15px] font-semibold tabular-nums text-ink">
                  {formatAmount(currentMonthSummary.balance)}
                </p>
              </div>
            </div>
          </Link>
    </div>
      ) : (
        <section className="rounded-xl border border-line-soft bg-surface p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted">
            Ringkasan Rekening
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {formatRupiah(totals.balance)}
          </p>
          <p className="mt-1 text-xs text-muted">
            Saldo akumulasi dari seluruh pemasukan dan pengeluaran yang tercatat.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line-soft pt-3 text-sm">
            <div>
              <p className="text-xs text-muted">Total Pemasukan</p>
              <p className="mt-0.5 font-semibold tabular-nums text-income">
                {formatRupiah(totals.income)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted">Total Pengeluaran</p>
              <p className="mt-0.5 font-semibold tabular-nums text-ink">
                {formatRupiah(totals.expense)}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
