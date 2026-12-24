"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

function buildMonthOptions(currentMonth: string): string[] {
  const set = new Set<string>([currentMonth]);
  const [yStr, mStr] = currentMonth.split("-");
  const base = new Date(Number(yStr), Number(mStr) - 1, 1);

  if (!Number.isNaN(base.getTime())) {
    for (let offset = -6; offset <= 2; offset += 1) {
      const d = new Date(base.getFullYear(), base.getMonth() + offset, 1);
      const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      set.add(val);
    }
  }

  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

function formatShortMonthYear(month: string): string {
  const [yStr, mStr] = month.split("-");
  const date = new Date(Number(yStr), Number(mStr) - 1, 1);
  if (Number.isNaN(date.getTime())) return month;
  return date.toLocaleDateString("id-ID", { month: "short", year: "numeric" });
}

export default function MonthSwitcher({
  month,
  type,
  categoryId,
}: {
  month: string;
  type: "EXPENSE" | "INCOME";
  categoryId: number;
}) {
  const router = useRouter();
  const options = buildMonthOptions(month);

  return (
    <label className="relative inline-flex items-center gap-1 rounded-lg border border-ink/15 bg-surface/30 px-2.5 py-1.5 text-ink transition-colors hover:bg-surface/45 md:border-line md:bg-surface md:text-ink md:hover:bg-app-bg">
      <span className="sr-only">Pilih bulan</span>
      <select
        aria-label="Pilih bulan"
        value={month}
        onChange={(e) => {
          const nextMonth = e.target.value;
          router.push(
            `/grafik/kategori?month=${nextMonth}&type=${type}&categoryId=${categoryId}`,
          );
        }}
        className="max-w-[8.5rem] appearance-none bg-transparent pr-4 text-xs font-semibold text-inherit focus:outline-none md:text-sm"
      >
        {options.map((opt) => (
          <option key={opt} value={opt} className="bg-surface text-ink">
            {formatShortMonthYear(opt)}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none -ml-3 h-3.5 w-3.5 shrink-0"
        aria-hidden="true"
      />
    </label>
  );
}
