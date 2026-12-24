import { Suspense } from "react";
import GrafikView from "@/components/grafik-view";
import MonthNav from "@/components/month-nav";
import {
  ChartSkeleton,
  ErrorNotice,
  MonthNavSkeleton,
  PageHeading,
} from "@/components/states";
import { requireUser } from "@/lib/auth";
import { getTransactions, type Transaction } from "@/lib/ecash";
import { getExpenseBreakdown, getIncomeBreakdown, getTotals } from "@/lib/format";
import { currentMonth, parseMonth } from "@/lib/month-server";

type SearchParams = { month?: string | string[] };

export default function GrafikPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <>
      <div className="hidden md:block">
        <PageHeading title="Grafik" note="Ringkasan pemasukan dan pengeluaran per kategori." />
      </div>
      <Suspense
        fallback={
          <div className="space-y-4">
            <MonthNavSkeleton />
            <ChartSkeleton />
          </div>
        }
      >
        <ChartContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function loadTransactions(month: string): Promise<Transaction[] | null> {
  try {
    return await getTransactions(month);
  } catch {
    return null;
  }
}

async function ChartContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { month: rawMonth } = await searchParams;
  await requireUser();
  const month = await parseMonth(rawMonth);
  const transactions = await loadTransactions(month);

  if (transactions === null) {
    return (
      <>
        <MonthNav month={month} />
        <ErrorNotice message="Pastikan MySQL berjalan dan database ecash bisa diakses, lalu muat ulang halaman." />
      </>
    );
  }

  const totals = getTotals(transactions);

  return (
    <div className="md:space-y-4">
      <div className="hidden md:block">
        <MonthNav month={month} />
      </div>
      <GrafikView
        month={month}
        currentMonthKey={await currentMonth()}
        expenseTotal={totals.expense}
        expenseItems={getExpenseBreakdown(transactions)}
        incomeTotal={totals.income}
        incomeItems={getIncomeBreakdown(transactions)}
      />
    </div>
  );
}
