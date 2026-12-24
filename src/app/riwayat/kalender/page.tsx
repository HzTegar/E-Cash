import { Suspense } from "react";
import CalendarView from "@/components/calendar-view";
import { ErrorNotice, HistorySkeleton } from "@/components/states";
import { requireUser } from "@/lib/auth";
import { getTransactions, type Transaction } from "@/lib/ecash";
import { parseMonth } from "@/lib/month-server";

type SearchParams = {
  month?: string | string[];
};

type MonthData =
  | { ok: true; transactions: Transaction[] }
  | { ok: false };

async function loadTransactions(month: string): Promise<MonthData> {
  try {
    const transactions = await getTransactions(month);
    return { ok: true, transactions };
  } catch {
    return { ok: false };
  }
}

export default function KalenderPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<HistorySkeleton />}>
      <KalenderContent searchParams={searchParams} />
    </Suspense>
  );
}

async function KalenderContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  await requireUser();
  const month = await parseMonth(params.month);
  const result = await loadTransactions(month);

  if (!result.ok) {
    return (
      <ErrorNotice message="Pastikan MySQL berjalan dan database ecash bisa diakses, lalu muat ulang halaman." />
    );
  }

  return <CalendarView month={month} transactions={result.transactions} />;
}
