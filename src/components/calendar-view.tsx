"use client";

import { ArrowLeft, ChevronDown, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Transaction } from "@/lib/ecash";
import { formatAmount, formatGroupDateParts } from "@/lib/format";
import { formatMonthShortName, monthYear } from "@/lib/month";
import CategoryIcon from "./category-icon";

const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function getCalendarCells(month: string): (number | null)[] {
  const [year, monthIndex] = month.split("-").map(Number);
  const firstDay = new Date(Date.UTC(year, monthIndex - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();

  const cells: (number | null)[] = Array.from({ length: firstDay }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(day);
  }
  return cells;
}

export default function CalendarView({
  month,
  transactions,
}: {
  month: string;
  transactions: Transaction[];
}) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const year = monthYear(month);
  const shortMonth = formatMonthShortName(month);
  const cells = getCalendarCells(month);

  const byDate = new Map<string, { income: number; expense: number; items: Transaction[] }>();
  for (const transaction of transactions) {
    const entry = byDate.get(transaction.date) ?? { income: 0, expense: 0, items: [] };
    if (transaction.type === "INCOME") entry.income += transaction.amount;
    else entry.expense += transaction.amount;
    entry.items.push(transaction);
    byDate.set(transaction.date, entry);
  }

  function handleMonthChange(next: string) {
    if (/^\d{4}-\d{2}$/.test(next)) {
      setSelectedDate(null);
      router.push(`/riwayat/kalender?month=${next}`);
    }
  }

  const selectedEntry = selectedDate ? byDate.get(selectedDate) : null;

  return (
    <div className="-mx-4 -mt-6 min-h-[calc(100dvh-4rem)] bg-surface pb-28 md:mx-0 md:mt-0 md:min-h-0 md:overflow-hidden md:rounded-xl md:border md:border-line md:pb-6">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center bg-brand px-4 py-3.5 text-ink">
        <div className="flex justify-start">
          <Link
            href={`/riwayat?month=${month}`}
            aria-label="Kembali ke riwayat"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink transition-colors duration-150 hover:bg-surface/35"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>

        <h1 className="text-center text-base font-bold tracking-tight">Kalender</h1>

        <div className="flex justify-end">
          <label className="relative flex cursor-pointer items-center gap-0.5 rounded-lg px-2 py-1 text-sm font-medium text-ink transition-colors duration-150 hover:bg-surface/35">
            <span>
              {shortMonth} {year}
            </span>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            <input
              type="month"
              value={month}
              onChange={(event) => handleMonthChange(event.target.value)}
              aria-label="Pilih bulan dan tahun"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>
      </header>

      <div className="px-3 pt-4">
        <div className="mb-2 grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS.map((day) => (
            <span key={day} className="text-xs font-medium text-ink">
              {day}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="min-h-[68px]" />;
            }

            const dateKey = `${month}-${String(day).padStart(2, "0")}`;
            const entry = byDate.get(dateKey);
            const hasActivity = Boolean(entry && (entry.income > 0 || entry.expense > 0));
            const isSelected = selectedDate === dateKey;

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setSelectedDate((current) => (current === dateKey ? null : dateKey))}
                className={`flex min-h-[68px] flex-col items-center justify-between rounded-md px-0.5 py-1.5 text-center transition-colors duration-150 ${
                  isSelected
                    ? "ring-2 ring-brand-strong"
                    : ""
                } ${hasActivity ? "bg-income-soft" : "bg-app-bg/60"}`}
              >
                <span className="text-sm font-medium leading-none tabular-nums text-ink">
                  {day}
                </span>

                <div className="flex w-full flex-col items-center gap-0.5 overflow-hidden">
                  {entry && entry.income > 0 && (
                    <span className="w-full truncate text-[9px] font-medium leading-tight tabular-nums text-income">
                      {formatAmount(entry.income)}
                    </span>
                  )}
                  {entry && entry.expense > 0 && (
                    <span className="w-full truncate text-[9px] font-medium leading-tight tabular-nums text-expense">
                      {formatAmount(entry.expense)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedDate && (
        <section className="mt-5 border-t border-line-soft px-4 pt-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-muted">
              {(() => {
                const { shortDate, weekday } = formatGroupDateParts(selectedDate);
                return `${shortDate} ${weekday}`;
              })()}
            </h2>
            {selectedEntry && (
              <div className="flex items-center gap-2 text-[11px] tabular-nums text-muted">
                {selectedEntry.expense > 0 && (
                  <span>Pengeluaran: {formatAmount(selectedEntry.expense)}</span>
                )}
                {selectedEntry.income > 0 && (
                  <span>Pemasukan: {formatAmount(selectedEntry.income)}</span>
                )}
              </div>
            )}
          </div>

          {!selectedEntry || selectedEntry.items.length === 0 ? (
            <p className="text-xs text-muted">Tidak ada transaksi di tanggal ini.</p>
          ) : (
            <div className="divide-y divide-line-soft">
              {selectedEntry.items.map((transaction) => {
                const isIncome = transaction.type === "INCOME";
                return (
                  <div key={transaction.id} className="flex items-center gap-3 py-2.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: `${transaction.colorHex}1A`,
                        color: transaction.colorHex,
                      }}
                    >
                      <CategoryIcon name={transaction.iconName} className="h-[18px] w-[18px]" />
                    </div>
                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                      {transaction.note || transaction.categoryName}
                    </p>
                    <p
                      className={`shrink-0 text-sm font-medium tabular-nums ${
                        isIncome ? "text-income" : "text-expense"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatAmount(transaction.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <Link
        href="/tambah"
        aria-label="Tambah transaksi"
        className="fixed bottom-20 right-4 z-10 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-ink shadow-md transition-colors duration-150 hover:bg-brand-strong hover:text-white md:bottom-6 md:right-6"
      >
        <Plus className="h-6 w-6" aria-hidden="true" />
      </Link>
    </div>
  );
}
