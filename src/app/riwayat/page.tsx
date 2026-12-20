import { io } from "next/cache";
import { Suspense } from "react";
import MonthNav from "@/components/month-nav";
import RiwayatHeader from "@/components/riwayat-header";
import TransactionList from "@/components/transaction-list";
import {
  ActionNotice,
  ErrorNotice,
  HistorySkeleton,
  MonthNavSkeleton,
  PageHeading,
} from "@/components/states";
import { getCategories, getTransactions, type Category, type Transaction } from "@/lib/ecash";
import { formatRupiah, getTotals } from "@/lib/format";
import { parseMonth } from "@/lib/month";

type SearchParams = {
  month?: string | string[];
  saved?: string | string[];
  updated?: string | string[];
  deleted?: string | string[];
  delete_error?: string | string[];
};

function hasFlag(value: string | string[] | undefined): boolean {
  return value === "1" || (Array.isArray(value) && value.includes("1"));
}

function Notice({ params }: { params: SearchParams }) {
  if (hasFlag(params.delete_error)) {
    return <ActionNotice tone="error" message="Transaksi gagal dihapus." />;
  }
  if (hasFlag(params.saved)) return <ActionNotice message="Transaksi tersimpan." />;
  if (hasFlag(params.updated)) return <ActionNotice message="Transaksi diperbarui." />;
  if (hasFlag(params.deleted)) return <ActionNotice message="Transaksi dihapus." />;
  return null;
}

function SummaryCard({
  label,
  value,
  tone = "ink",
  className = "",
}: {
  label: string;
  value: string;
  tone?: "ink" | "income" | "expense";
  className?: string;
}) {
  const color = tone === "income" ? "text-income" : tone === "expense" ? "text-expense" : "text-ink";

  return (
    <div className={`rounded-xl border border-line bg-surface p-4 ${className}`}>
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${color}`}>{value}</p>
    </div>
  );
}

type MonthData =
  | { ok: true; transactions: Transaction[]; categories: Category[] }
  | { ok: false };

async function loadMonthData(month: string): Promise<MonthData> {
  try {
    const [transactions, categories] = await Promise.all([
      getTransactions(month),
      getCategories(),
    ]);
    return { ok: true, transactions, categories };
  } catch {
    return { ok: false };
  }
}

export default function RiwayatPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <>
      <div className="hidden md:block">
        <PageHeading title="Riwayat" note="Transaksi bulan aktif, terbaru lebih dulu." />
      </div>
      <Suspense
        fallback={
          <div className="space-y-4">
            <MonthNavSkeleton />
            <HistorySkeleton />
          </div>
        }
      >
        <RiwayatContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function RiwayatContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  await io();
  const month = parseMonth(params.month);
  const result = await loadMonthData(month);
  const totals = getTotals(result.ok ? result.transactions : []);

  return (
    <>
      <RiwayatHeader
        month={month}
        expense={totals.expense}
        income={totals.income}
        net={totals.net}
      />

      <div className="hidden md:block">
        <MonthNav month={month} />
      </div>

      <Notice params={params} />

      {!result.ok ? (
        <ErrorNotice message="Pastikan MySQL berjalan dan database ecash bisa diakses, lalu muat ulang halaman." />
      ) : (
        <>
          <div className="mb-5 hidden grid-cols-3 gap-3 md:grid">
            <SummaryCard
              label="Pemasukan"
              value={formatRupiah(totals.income)}
              tone="income"
            />
            <SummaryCard
              label="Pengeluaran"
              value={formatRupiah(totals.expense)}
              tone="expense"
            />
            <SummaryCard
              label="Sisa / Saldo"
              value={formatRupiah(totals.net)}
              tone={totals.net < 0 ? "expense" : totals.net > 0 ? "income" : "ink"}
            />
          </div>

          <TransactionList
            transactions={result.transactions}
            categories={result.categories}
            month={month}
          />
        </>
      )}
    </>
  );
}
