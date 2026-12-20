import { Suspense } from "react";
import { ErrorNotice, PageHeading } from "@/components/states";
import {
  getAllTimeTotals,
  getMonthlySummary,
  type AllTimeTotals,
  type MonthlySummary,
} from "@/lib/ecash";
import { formatRupiah } from "@/lib/format";
import { formatMonthName, monthYear } from "@/lib/month";

export default function LaporanPage() {
  return (
    <>
      <PageHeading
        title="Laporan"
        note="Rekap saldo dan pergerakan uang per bulan."
      />
      <Suspense fallback={<ReportSkeleton />}>
        <LaporanContent />
      </Suspense>
    </>
  );
}

type ReportData =
  | { ok: true; totals: AllTimeTotals; months: MonthlySummary[] }
  | { ok: false };

async function loadReport(): Promise<ReportData> {
  try {
    const [totals, months] = await Promise.all([getAllTimeTotals(), getMonthlySummary()]);
    return { ok: true, totals, months };
  } catch {
    return { ok: false };
  }
}

function SummaryRow({
  label,
  value,
  tone = "ink",
}: {
  label: string;
  value: string;
  tone?: "ink" | "income" | "expense";
}) {
  const color =
    tone === "income" ? "text-income" : tone === "expense" ? "text-expense" : "text-ink";
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-3 last:border-b-0">
      <p className="text-sm text-muted">{label}</p>
      <p className={`text-base font-semibold tabular-nums ${color}`}>{value}</p>
    </div>
  );
}

function MonthRow({ item }: { item: MonthlySummary }) {
  const balanceColor =
    item.balance < 0 ? "text-expense" : item.balance > 0 ? "text-income" : "text-ink";

  return (
    <li className="border-b border-line-soft py-3 last:border-b-0">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-ink">{formatMonthName(item.month)}</p>
        <p className="text-xs text-muted">
          Saldo akhir bulan{" "}
          <span className={`font-medium tabular-nums ${balanceColor}`}>
            {formatRupiah(item.balance)}
          </span>
        </p>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        <p className="text-muted">
          Pemasukan{" "}
          <span className="font-medium tabular-nums text-income">
            {formatRupiah(item.income)}
          </span>
        </p>
        <p className="text-muted">
          Pengeluaran{" "}
          <span className="font-medium tabular-nums text-expense">
            {formatRupiah(item.expense)}
          </span>
        </p>
      </div>
    </li>
  );
}

async function LaporanContent() {
  const result = await loadReport();

  if (!result.ok) {
    return (
      <ErrorNotice message="Pastikan MySQL berjalan dan database ecash bisa diakses, lalu muat ulang halaman." />
    );
  }

  const { totals, months } = result;

  // Group months by year (years desc). Months within a year are already desc from query.
  const byYear = new Map<number, MonthlySummary[]>();
  for (const m of months) {
    const y = monthYear(m.month);
    const list = byYear.get(y);
    if (list) list.push(m);
    else byYear.set(y, [m]);
  }
  const years = [...byYear.keys()].sort((a, b) => b - a);

  const totalBalanceColor =
    totals.balance < 0 ? "text-expense" : totals.balance > 0 ? "text-income" : "text-ink";

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-line bg-surface p-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
          Total saldo
        </p>
        <p className={`mt-2 text-3xl font-bold tabular-nums ${totalBalanceColor}`}>
          {formatRupiah(totals.balance)}
        </p>
        <p className="mt-1 text-xs text-muted">
          Akumulasi seluruh pemasukan dikurangi seluruh pengeluaran, sejak awal pemakaian.
        </p>

        <div className="mt-4 border-t border-line-soft pt-1">
          <SummaryRow
            label="Total pemasukan (sejak awal)"
            value={formatRupiah(totals.income)}
            tone="income"
          />
          <SummaryRow
            label="Total pengeluaran (sejak awal)"
            value={formatRupiah(totals.expense)}
            tone="expense"
          />
        </div>
      </section>

      {months.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface/70 px-4 py-6 text-center text-sm text-muted">
          Belum ada transaksi tercatat.
        </div>
      ) : (
        years.map((year) => {
          const items = byYear.get(year) ?? [];
          const yearIncome = items.reduce((s, i) => s + i.income, 0);
          const yearExpense = items.reduce((s, i) => s + i.expense, 0);
          const yearBalance = yearIncome - yearExpense;
          const yearBalanceColor =
            yearBalance < 0 ? "text-expense" : yearBalance > 0 ? "text-income" : "text-ink";

          return (
            <section key={year} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                    Pengeluaran tahun
                  </p>
                  <h2 className="mt-1 text-lg font-semibold tabular-nums text-ink">{year}</h2>
                </div>
                <div className="text-right text-xs text-muted">
                  <p>
                    Masuk{" "}
                    <span className="font-medium tabular-nums text-income">
                      {formatRupiah(yearIncome)}
                    </span>
                  </p>
                  <p className="mt-0.5">
                    Keluar{" "}
                    <span className="font-medium tabular-nums text-expense">
                      {formatRupiah(yearExpense)}
                    </span>
                  </p>
                  <p className="mt-0.5">
                    Saldo tahun{" "}
                    <span className={`font-medium tabular-nums ${yearBalanceColor}`}>
                      {formatRupiah(yearBalance)}
                    </span>
                  </p>
                </div>
              </div>

              <ul className="mt-1">
                {items.map((item) => (
                  <MonthRow key={item.month} item={item} />
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <div className="h-44 rounded-xl bg-line-soft" />
      <div className="h-56 rounded-xl bg-line-soft" />
    </div>
  );
}
