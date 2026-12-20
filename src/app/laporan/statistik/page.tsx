import { Suspense } from "react";
import StatistikView from "@/components/statistik-view";
import { ErrorNotice } from "@/components/states";
import { getMonthlySummary, type MonthlySummary } from "@/lib/ecash";
import { currentMonth, monthYear } from "@/lib/month";

export default function StatistikPage() {
  return (
    <Suspense fallback={<StatistikSkeleton />}>
      <StatistikContent />
    </Suspense>
  );
}

type StatistikData =
  | { ok: true; months: MonthlySummary[]; currentYear: number }
  | { ok: false };

async function loadStatistik(): Promise<StatistikData> {
  try {
    const months = await getMonthlySummary();
    const currentYear = monthYear(currentMonth());
    return { ok: true, months, currentYear };
  } catch {
    return { ok: false };
  }
}

async function StatistikContent() {
  const result = await loadStatistik();

  if (!result.ok) {
    return (
      <ErrorNotice message="Pastikan MySQL berjalan dan database ecash bisa diakses, lalu muat ulang halaman." />
    );
  }

  return (
    <StatistikView
      months={result.months}
      currentYear={result.currentYear}
    />
  );
}

function StatistikSkeleton() {
  return (
    <div aria-hidden="true" className="-mx-4 -mt-6 space-y-0 md:mx-0 md:mt-0">
      <div className="h-44 bg-brand/60 md:rounded-t-2xl" />
      <div className="space-y-3 bg-surface p-4">
        <div className="h-5 rounded bg-line-soft" />
        <div className="h-10 rounded bg-line-soft" />
        <div className="h-10 rounded bg-line-soft" />
        <div className="h-10 rounded bg-line-soft" />
      </div>
    </div>
  );
}
