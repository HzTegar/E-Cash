"use client";

import { Calendar, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatAmount } from "@/lib/format";
import { formatMonthShortName, monthYear } from "@/lib/month";

export default function RiwayatHeader({
  month,
  expense,
  income,
  net,
}: {
  month: string;
  expense: number;
  income: number;
  net: number;
}) {
  const router = useRouter();
  const year = monthYear(month);
  const shortMonth = formatMonthShortName(month);

  function handleMonthChange(next: string) {
    if (/^\d{4}-\d{2}$/.test(next)) {
      router.push(`/riwayat?month=${next}`);
    }
  }



  
  return (
    <header className="-mx-4 -mt-6 mb-3 bg-brand px-4 pb-3.5 pt-3.5 text-ink md:hidden">
      <div className="relative flex items-center justify-center">
        <h1 className="text-center text-base font-bold tracking-tight">E-Cash</h1>
        <Link
          href={`/riwayat/kalender?month=${month}`}
          prefetch={true}
          aria-label="Buka kalender bulanan"
          className="absolute right-0 flex h-8 w-8 items-center justify-center rounded-lg text-ink transition-colors duration-150 hover:bg-surface/35"
        >
          <Calendar className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-3 grid grid-cols-[auto_1fr_1fr_1fr] items-end gap-x-3">
        <label className="relative flex cursor-pointer flex-col items-start rounded-lg border border-ink/15 bg-surface/35 px-2.5 py-1">
          <span className="text-[10px] leading-tight text-ink/75">{year}</span>
          <span className="flex items-center gap-0.5 text-sm font-semibold leading-tight text-ink">
            {shortMonth}
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <input
            type="month"
            value={month}
            onChange={(event) => handleMonthChange(event.target.value)}
            aria-label="Pilih bulan dan tahun"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>

        <div className="min-w-0">
          <p className="truncate text-[11px] text-ink/75">Pengeluaran</p>
          <p className="truncate text-[15px] font-semibold leading-tight tabular-nums text-ink">
            {formatAmount(expense)}
          </p>
        </div>

        <div className="min-w-0">
          <p className="truncate text-[11px] text-ink/75">Pemasukan</p>
          <p className="truncate text-[15px] font-semibold leading-tight tabular-nums text-ink">
            {formatAmount(income)}
          </p>
        </div>

        <div className="min-w-0">
          <p className="truncate text-[11px] text-ink/75">Saldo</p>
          <p className="truncate text-[15px] font-semibold leading-tight tabular-nums text-ink">
            {formatAmount(net)}
          </p>
        </div>
      </div>
    </header>
  );
}
