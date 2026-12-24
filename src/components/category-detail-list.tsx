"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Transaction } from "@/lib/ecash";
import { formatAmount } from "@/lib/format";

type SortMode = "date" | "amount";

function formatDateIndo(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export default function CategoryDetailList({
  transactions,
  monthLabel,
  categoryName,
  typeLabel,
  colorHex,
  backHref,
}: {
  transactions: Transaction[];
  monthLabel: string;
  categoryName: string;
  typeLabel: string;
  colorHex: string;
  backHref: string;
}) {
  const [sortBy, setSortBy] = useState<SortMode>("amount");

  const sorted = useMemo(() => {
    const copy = [...transactions];
    if (sortBy === "amount") {
      return copy.sort(
        (a, b) => b.amount - a.amount || b.date.localeCompare(a.date) || b.id - a.id,
      );
    }
    return copy.sort(
      (a, b) => b.date.localeCompare(a.date) || b.amount - a.amount || b.id - a.id,
    );
  }, [transactions, sortBy]);

  if (transactions.length === 0) {
    return (
      <section className="-mx-4 bg-surface px-4 py-8 md:mx-0 md:rounded-xl md:border md:border-line md:px-5">
        <p className="text-sm font-medium text-ink">Belum ada transaksi di kategori ini.</p>
        <p className="mt-1 text-xs text-muted">
          Tidak ada {typeLabel.toLowerCase()} untuk “{categoryName}” pada {monthLabel}.
        </p>
        <Link
          href={backHref}
          className="mt-4 inline-flex rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
        >
          Kembali ke grafik
        </Link>
      </section>
    );
  }

  return (
    <section className="-mx-4 border-y border-line-soft bg-surface md:mx-0 md:rounded-xl md:border md:border-line">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft px-4 py-3 md:px-5">
        <div>
          <h2 className="text-sm font-semibold text-ink">Daftar transaksi</h2>
          <p className="mt-0.5 text-[11px] text-muted">
            {transactions.length} item · {typeLabel.toLowerCase()}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-line bg-app-bg/50 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setSortBy("date")}
            aria-pressed={sortBy === "date"}
            className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
              sortBy === "date"
                ? "bg-surface text-ink shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            Tanggal
          </button>
          <button
            type="button"
            onClick={() => setSortBy("amount")}
            aria-pressed={sortBy === "amount"}
            className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
              sortBy === "amount"
                ? "bg-surface text-ink shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            Nominal
          </button>
        </div>
      </div>

      <ul className="divide-y divide-line-soft">
        {sorted.map((tx) => {
          const title = tx.note?.trim() || tx.categoryName;
          return (
            <li key={tx.id} className="flex items-start justify-between gap-4 px-4 py-3.5 md:px-5">
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: colorHex }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{title}</p>
                  <p className="mt-0.5 text-xs text-muted">{formatDateIndo(tx.date)}</p>
                </div>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                {formatAmount(tx.amount)}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

