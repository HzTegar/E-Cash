import { Suspense } from "react";
import LaporanView from "@/components/laporan-view";
import { ErrorNotice } from "@/components/states";
import { requireUser } from "@/lib/auth";
import {
  getAllTimeTotals,
  getMonthSummary,
  type AllTimeTotals,
  type MonthlySummary,
} from "@/lib/ecash";
import { currentMonth } from "@/lib/month-server";

export default function LaporanPage() {
  return (
    <Suspense fallback={<ReportSkeleton />}>
      <LaporanContent />
    </Suspense>
  );
}

type ReportData =
  | { ok: true; currentMonthSummary: MonthlySummary; totals: AllTimeTotals }
  | { ok: false };

async function loadReport(): Promise<ReportData> {
  await requireUser();
  try {
    const activeMonth = await currentMonth();
    const [currentMonthSummary, totals] = await Promise.all([
      getMonthSummary(activeMonth),
      getAllTimeTotals(),
    ]);
    return { ok: true, currentMonthSummary, totals };
  } catch {
    return { ok: false };
  }
}

async function LaporanContent() {
  const result = await loadReport();

  if (!result.ok) {
    return (
      <ErrorNotice message="Pastikan MySQL berjalan dan database ecash bisa diakses, lalu muat ulang halaman." />
    );
  }

  return (
    <LaporanView
      currentMonthSummary={result.currentMonthSummary}
      totals={result.totals}
    />
  );
}

function ReportSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <div className="-mx-4 -mt-6 h-16 bg-brand/60 md:mx-0 md:mt-0 md:rounded-xl" />
      <div className="h-28 rounded-xl bg-line-soft" />
      <div className="h-40 rounded-xl bg-line-soft" />
    </div>
  );
}
