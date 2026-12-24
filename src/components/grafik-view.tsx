"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import DonutChart from "./donut-chart";
import type { BreakdownItem } from "@/lib/format";
import {
  formatMonthShortName,
  monthList,
  monthYear,
  shiftMonth,
} from "@/lib/month";

type View = "EXPENSE" | "INCOME";

type Props = {
  month: string;
  currentMonthKey: string;
  expenseTotal: number;
  expenseItems: BreakdownItem[];
  incomeTotal: number;
  incomeItems: BreakdownItem[];
};

const options: { value: View; label: string }[] = [
  { value: "EXPENSE", label: "Pengeluaran" },
  { value: "INCOME", label: "Pemasukan" },
];

const MONTHS_PER_PAGE = 12;

function getMonthTabLabel(tabMonth: string, currentMonthKey: string): string {
  if (tabMonth === currentMonthKey) return "Bulan ini";
  if (tabMonth === shiftMonth(currentMonthKey, -1)) return "Bulan lalu";
  return `${formatMonthShortName(tabMonth)} ${monthYear(tabMonth)}`;
}

export default function GrafikView({
  month,
  currentMonthKey,
  expenseTotal,
  expenseItems,
  incomeTotal,
  incomeItems,
}: Props) {
  const [view, setView] = useState<View>("EXPENSE");
  const [olderPages, setOlderPages] = useState(0);
  const [newerPages, setNewerPages] = useState(0);
  const stripRef = useRef<HTMLDivElement>(null);
  const activeTabRef = useRef<HTMLAnchorElement>(null);
  const scrollAdjustRef = useRef<{ before: number; direction: "older" | "newer" | "older-collapse" } | null>(null);

  const isExpense = view === "EXPENSE";

  const baseEnd = month;
  const start = shiftMonth(shiftMonth(baseEnd, -3), -olderPages * MONTHS_PER_PAGE);
  const end = shiftMonth(baseEnd, newerPages * MONTHS_PER_PAGE);
  const monthTabs = monthList(start, end);

  function extendMonths(direction: "older" | "newer") {
    const strip = stripRef.current;
    if (!strip) return;

    scrollAdjustRef.current = { before: strip.scrollWidth, direction };
    if (direction === "older") setOlderPages((pages) => pages + 1);
    else setNewerPages((pages) => pages + 1);
  }

  function collapseMonths(direction: "older" | "newer") {
    const strip = stripRef.current;
    if (!strip) return;

    if (direction === "older") {
      scrollAdjustRef.current = { before: strip.scrollWidth, direction: "older-collapse" };
      setOlderPages((pages) => Math.max(0, pages - 1));
      return;
    }

    setNewerPages((pages) => Math.max(0, pages - 1));
  }

  useEffect(() => {
    const strip = stripRef.current;
    const adjust = scrollAdjustRef.current;
    if (strip && adjust) {
      if (adjust.direction === "older") {
        strip.scrollLeft += strip.scrollWidth - adjust.before;
      } else if (adjust.direction === "older-collapse") {
        strip.scrollLeft = Math.max(0, strip.scrollLeft - (adjust.before - strip.scrollWidth));
      }
      scrollAdjustRef.current = null;
    }
  }, [monthTabs.length]);

  useEffect(() => {
    const strip = stripRef.current;
    const tab = activeTabRef.current;
    if (!strip || !tab) return;

    const stripBox = strip.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    strip.scrollTo({
      left: strip.scrollLeft + tabBox.left - stripBox.left - (stripBox.width - tabBox.width) / 2,
      behavior: "smooth",
    });
  }, [month]);

  return (
    <div className="md:space-y-4">
      {/* Mobile Header matching reference layout */}
      <header className="-mx-4 -mt-6 bg-brand px-4 py-3 text-ink md:hidden">
        <div className="relative flex items-center justify-center">
          <div
            className="inline-flex overflow-hidden rounded-lg border border-ink"
            role="radiogroup"
            aria-label="Pilih jenis grafik"
          >
            {options.map((option) => {
              const active = view === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setView(option.value)}
                  className={`min-w-[110px] px-4 py-1.5 text-sm font-semibold transition-colors duration-150 ${
                    active ? "bg-ink text-surface" : "bg-transparent text-ink"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Mobile Month Tabs */}
      <nav
        aria-label="Pilih bulan grafik"
        className="-mx-4 border-b border-line-soft bg-surface md:hidden"
      >
        <div
          ref={stripRef}
          className="flex gap-1 overflow-x-auto px-2 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {olderPages > 0 ? (
            <button
              type="button"
              onClick={() => collapseMonths("older")}
              aria-label="Sembunyikan 12 bulan sebelum"
              className="min-w-[72px] shrink-0 rounded-lg border border-line bg-surface px-2 py-2 text-center text-[11px] font-semibold text-muted transition-colors duration-150 hover:border-brand hover:text-brand-strong"
            >
              Tutup
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => extendMonths("older")}
            aria-label="Tampilkan 12 bulan sebelum"
            className="min-w-[92px] shrink-0 rounded-lg border border-line bg-app-bg px-2 py-2 text-center text-[11px] font-semibold text-muted transition-colors duration-150 hover:border-brand hover:text-brand-strong"
          >
            Bulan sebelum
          </button>

          {monthTabs.map((tabMonth) => {
            const active = tabMonth === month;
            return (
              <Link
                key={tabMonth}
                ref={active ? activeTabRef : undefined}
                href={`/grafik?month=${tabMonth}`}
                prefetch={true}
                aria-current={active ? "page" : undefined}
                className={`min-w-[78px] shrink-0 border-b-2 px-2 py-2 text-center text-xs transition-colors duration-150 ${
                  active
                    ? "border-brand-strong bg-brand-soft/40 font-semibold text-ink"
                    : "border-transparent font-medium text-muted hover:text-ink"
                }`}
              >
                {getMonthTabLabel(tabMonth, currentMonthKey)}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => extendMonths("newer")}
            aria-label="Tampilkan 12 bulan berikut"
            className="min-w-[92px] shrink-0 rounded-lg border border-line bg-app-bg px-2 py-2 text-center text-[11px] font-semibold text-muted transition-colors duration-150 hover:border-brand hover:text-brand-strong"
          >
            Bulan berikut
          </button>

          {newerPages > 0 ? (
            <button
              type="button"
              onClick={() => collapseMonths("newer")}
              aria-label="Sembunyikan 12 bulan berikut"
              className="min-w-[72px] shrink-0 rounded-lg border border-line bg-surface px-2 py-2 text-center text-[11px] font-semibold text-muted transition-colors duration-150 hover:border-brand hover:text-brand-strong"
            >
              Tutup
            </button>
          ) : null}
        </div>
      </nav>

      {/* Desktop Toggle */}
      <div className="hidden justify-center md:flex">
        <div
          className="inline-flex rounded-lg border border-line bg-surface p-1"
          role="radiogroup"
          aria-label="Pilih jenis grafik"
        >
          {options.map((option) => {
            const active = view === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setView(option.value)}
                className={`min-w-[120px] rounded-md px-4 py-2 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? option.value === "INCOME"
                      ? "bg-income text-white"
                      : "bg-expense text-white"
                    : "text-muted hover:bg-app-bg hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <DonutChart
        total={isExpense ? expenseTotal : incomeTotal}
        items={isExpense ? expenseItems : incomeItems}
        label={isExpense ? "Pengeluaran" : "Pemasukan"}
        emptyLabel={
          isExpense
            ? "Belum ada pengeluaran tercatat di bulan ini."
            : "Belum ada pemasukan tercatat di bulan ini."
        }
        month={month}
        type={view}
      />
    </div>
  );
}
