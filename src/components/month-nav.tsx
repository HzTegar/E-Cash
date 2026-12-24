import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonthLabel, shiftMonth } from "@/lib/month";

export default function MonthNav({ month }: { month: string }) {
  return (
    <div className="mb-4 flex items-center justify-between rounded-xl border border-line bg-surface px-2 py-2">
      <Link
        href={`?month=${shiftMonth(month, -1)}`}
        prefetch={true}
        aria-label="Bulan sebelumnya"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-brand-soft hover:text-brand-strong"
      >
        <ChevronLeft className="h-5 w-5" />
      </Link>
      <p className="text-sm font-semibold tabular-nums text-ink">
        {formatMonthLabel(month)}
      </p>
      <Link
        href={`?month=${shiftMonth(month, 1)}`}
        prefetch={true}
        aria-label="Bulan berikutnya"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-brand-soft hover:text-brand-strong"
      >
        <ChevronRight className="h-5 w-5" />
      </Link>
    </div>
  );
}
