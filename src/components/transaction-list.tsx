"use client";

import Link from "next/link";
import { useState } from "react";
import EditTransactionRow from "./edit-transaction-row";
import type { Category, Transaction, TransactionType } from "@/lib/ecash";
import { formatDateLabel } from "@/lib/format";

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
      <div className="mb-4 inline-flex rounded-lg border border-line bg-surface p-1">
        {filters.map((option) => {
          const active = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(option.value)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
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
        <div className="space-y-5">
          {[...groups.entries()].map(([date, items]) => (
            <section key={date}>
              <h2 className="mb-2 px-1 text-xs text-muted">{formatDateLabel(date)}</h2>
              <div className="space-y-2">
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
          ))}
        </div>
      )}
    </div>
  );
}
