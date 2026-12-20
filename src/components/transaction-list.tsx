"use client";

import Link from "next/link";
import { useState } from "react";
import EditTransactionRow from "./edit-transaction-row";
import type { Category, Transaction, TransactionType } from "@/lib/ecash";
import { formatAmount, formatDateLabel, formatGroupDateParts, getTotals } from "@/lib/format";

type Filter = "ALL" | TransactionType;

const filters: { value: Filter; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "EXPENSE", label: "Pengeluaran" },
  { value: "INCOME", label: "Pemasukan" },
];

export default function TransactionList({
  transactions,
  categories,
  month,
}: {
  transactions: Transaction[];
  categories: Category[];
  month: string;
}) {
  const [filter, setFilter] = useState<Filter>("ALL");

  const visible =
    filter === "ALL"
      ? transactions
      : transactions.filter((transaction) => transaction.type === filter);

  const groups = new Map<string, Transaction[]>();
  for (const transaction of visible) {
    const items = groups.get(transaction.date);
    if (items) items.push(transaction);
    else groups.set(transaction.date, [transaction]);
  }

  return (
    <div>
      <div className="mb-3 grid w-full grid-cols-3 rounded-lg border border-line bg-surface p-1 md:mb-4 md:inline-flex md:w-auto">
        {filters.map((option) => {
          const active = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(option.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 md:text-sm ${
                active
                  ? "bg-brand text-white"
                  : "text-muted hover:bg-brand-soft hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">
          {transactions.length === 0 ? (
            <>
              <p className="font-medium text-ink">Belum ada transaksi di bulan ini.</p>
              <p className="mt-1 text-xs">
                Catat pemasukan atau pengeluaran pertama dari halaman Tambahkan.
              </p>
              <Link
                href="/tambah"
                className="mt-3 inline-flex rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-strong"
              >
                Tambah transaksi
              </Link>
            </>
          ) : (
            <p>Tidak ada transaksi pada filter ini.</p>
          )}
        </div>
      ) : (
        <div className="-mx-4 border-y border-line-soft bg-surface md:mx-0 md:space-y-5 md:border-y-0 md:bg-transparent">
          {[...groups.entries()].map(([date, items]) => {
            const { shortDate, weekday } = formatGroupDateParts(date);
            const dayTotals = getTotals(items);

            return (
              <section key={date} className="border-b border-line-soft last:border-b-0 md:border-b-0">
                <h2 className="flex items-center justify-between gap-2 border-b border-line-soft bg-surface px-4 py-2 text-xs text-muted md:mb-2 md:block md:border-b-0 md:bg-transparent md:px-1 md:py-0">
                  <span className="hidden md:inline">{formatDateLabel(date)}</span>
                  <span className="flex shrink-0 items-center gap-2 md:hidden">
                    <span className="tabular-nums">{shortDate}</span>
                    <span>{weekday}</span>
                  </span>
                  <span className="flex min-w-0 items-center gap-2.5 truncate text-[11px] tabular-nums md:hidden">
                    {dayTotals.expense > 0 && (
                      <span>Pengeluaran: {formatAmount(dayTotals.expense)}</span>
                    )}
                    {dayTotals.income > 0 && (
                      <span>Pemasukan: {formatAmount(dayTotals.income)}</span>
                    )}
                  </span>
                </h2>
                <div className="divide-y divide-line-soft md:space-y-2 md:divide-y-0">
                  {items.map((transaction) => (
                    <EditTransactionRow
                      key={transaction.id}
                      transaction={transaction}
                      categories={categories}
                      month={month}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
