import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import CategoryDetailList from "@/components/category-detail-list";
import CategoryDailyChart from "@/components/category-daily-chart";
import MonthSwitcher from "@/components/month-switcher";
import { ChartSkeleton, ErrorNotice } from "@/components/states";
import { requireUser } from "@/lib/auth";
import { getCategories, getTransactions } from "@/lib/ecash";
import { formatRupiah } from "@/lib/format";
import { formatMonthLabel } from "@/lib/month";
import { parseMonth } from "@/lib/month-server";

type SearchParams = {
  month?: string | string[];
  type?: string | string[];
  categoryId?: string | string[];
};

function parseType(
  value: string | string[] | undefined,
): "EXPENSE" | "INCOME" | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "EXPENSE" || raw === "INCOME" ? raw : null;
}

function parseCategoryId(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

function formatAverage(value: number): string {
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export default function GrafikKategoriPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<ChartSkeleton />}>
      <KategoriContent searchParams={searchParams} />
    </Suspense>
  );
}

async function loadData(month: string, type: "EXPENSE" | "INCOME") {
  try {
    const [transactions, categories] = await Promise.all([
      getTransactions(month),
      getCategories(type),
    ]);
    return { ok: true as const, transactions, categories };
  } catch {
    return { ok: false as const };
  }
}

async function KategoriContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  await requireUser();

  const month = await parseMonth(params.month);
  const type = parseType(params.type);
  const categoryId = parseCategoryId(params.categoryId);

  if (!type || !categoryId) notFound();

  const result = await loadData(month, type);
  if (!result.ok) {
    return (
      <ErrorNotice message="Pastikan MySQL berjalan dan database ecash bisa diakses, lalu muat ulang halaman." />
    );
  }

  const { transactions, categories } = result;
  const category = categories.find((c) => c.id === categoryId);
  const categoryTransactions = transactions.filter(
    (t) => t.type === type && t.categoryId === categoryId,
  );

  // Show 404 only when the category doesn't exist at all.
  if (!category && categoryTransactions.length === 0) notFound();

  const categoryName =
    category?.name ?? categoryTransactions[0]?.categoryName ?? "Kategori";
  const colorHex =
    category?.colorHex ?? categoryTransactions[0]?.colorHex ?? "#0E7490";

  const total = categoryTransactions.reduce((sum, t) => sum + t.amount, 0);
  const dayCount = daysInMonth(month);
  const average = dayCount > 0 ? total / dayCount : 0;
  const isIncome = type === "INCOME";
  const typeLabel = isIncome ? "Pemasukan" : "Pengeluaran";
  const backHref = `/grafik?month=${month}`;
  const monthLabel = formatMonthLabel(month);

  return (
    <div className="md:space-y-4">
      {/* Mobile header */}
      <header className="-mx-4 -mt-6 bg-brand px-4 py-3 text-ink md:hidden">
        <div className="flex items-center gap-2">
          <Link
            href={backHref}
            aria-label="Kembali ke grafik"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-surface/25"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-base font-bold tracking-tight">{categoryName}</p>
            <p className="text-[11px] text-ink/75">{typeLabel}</p>
          </div>
          <div className="shrink-0">
            <MonthSwitcher month={month} type={type} categoryId={categoryId} />
          </div>
        </div>
      </header>

      {/* Desktop header */}
      <div className="hidden md:block">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke grafik
        </Link>
        <div className="mt-3 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
              {typeLabel} Â· {monthLabel}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
              {categoryName}
            </h1>
          </div>
          <MonthSwitcher month={month} type={type} categoryId={categoryId} />
        </div>
      </div>

      {/* Summary + chart */}
      <section className="-mx-4 border-b border-line-soft bg-surface md:mx-0 md:rounded-xl md:border md:border-line">
        <div className="px-4 pt-5 pb-4 md:px-5 md:pt-5">
          <p className="text-xs font-medium text-muted md:hidden">{monthLabel}</p>

          <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                Total
              </p>
              <p
                className="mt-1 text-[30px] font-bold leading-none tracking-tight tabular-nums"
                style={{ color: total > 0 ? colorHex : "var(--color-ink)" }}
              >
                {formatRupiah(total)}
              </p>
            </div>

            <div className="sm:text-right">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                Rata-rata / hari
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-ink">
                Rp {formatAverage(average)}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-ink">Per hari</p>
              <p className="text-[11px] tabular-nums text-muted">
                {categoryTransactions.length} transaksi
              </p>
            </div>
            <CategoryDailyChart
              month={month}
              transactions={categoryTransactions}
              colorHex={colorHex}
            />
          </div>
        </div>
      </section>

      {/* List */}
      <CategoryDetailList
        transactions={categoryTransactions}
        monthLabel={monthLabel}
        categoryName={categoryName}
        typeLabel={typeLabel}
        colorHex={colorHex}
        backHref={backHref}
      />
    </div>
  );
}

