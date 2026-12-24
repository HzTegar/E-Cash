import { Suspense } from "react";
import { LogOut, ShieldCheck, TrendingDown, TrendingUp, User, Wallet } from "lucide-react";
import { logoutAction } from "@/app/actions";
import ChangePasswordForm from "@/components/change-password-form";
import { ErrorNotice } from "@/components/states";
import { requireUser } from "@/lib/auth";
import { getProfileData, type ProfileData } from "@/lib/ecash";
import { formatAmount, formatRupiah } from "@/lib/format";
import { formatMonthLabel } from "@/lib/month";

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}

function formatJoinedDate(value: string): string {
  if (!value) return "-";
  const parsed = new Date(value.includes("T") ? value : `${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

async function ProfileContent() {
  // Pastikan redirect auth tidak tertelan oleh catch di bawah.
  await requireUser();

  let data: ProfileData;
  try {
    data = await getProfileData();
  } catch {
    return (
      <ErrorNotice message="Pastikan MySQL berjalan dan database bisa diakses, lalu muat ulang halaman." />
    );
  }

  const initial = data.name.trim().charAt(0).toUpperCase() || "U";
  const maxFlow = Math.max(
    1,
    ...data.monthly.map((item) => Math.max(item.income, item.expense)),
  );

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">Profile</h1>
        <p className="mt-1 text-xs text-muted">
          Informasi akun, keamanan, dan alur kas kamu.
        </p>
      </header>

      {/* Informasi akun */}
      <section className="rounded-xl border border-line-soft bg-surface p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-soft text-lg font-bold text-brand-strong">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-ink">{data.name}</p>
            <p className="truncate text-xs text-muted">{data.email}</p>
          </div>
          <User className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line-soft pt-4 text-center">
          <div className="rounded-lg bg-app-bg px-2 py-2.5">
            <p className="text-lg font-bold tabular-nums text-ink">{data.transactionCount}</p>
            <p className="text-[11px] text-muted">Transaksi</p>
          </div>
          <div className="rounded-lg bg-app-bg px-2 py-2.5">
            <p className="text-lg font-bold tabular-nums text-ink">{data.categoryCount}</p>
            <p className="text-[11px] text-muted">Kategori</p>
          </div>
          <div className="rounded-lg bg-app-bg px-2 py-2.5">
            <p className="text-[11px] text-muted">Bergabung</p>
            <p className="mt-1 truncate text-[11px] font-medium text-ink">
              {formatJoinedDate(data.createdAt)}
            </p>
          </div>
        </div>
      </section>

      {/* Alur kas */}
      <section className="rounded-xl border border-line-soft bg-surface p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:p-5">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-brand-strong" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink">Alur kas</h2>
        </div>
        <p className="mt-1 text-xs text-muted">
          Akumulasi seluruh pemasukan dan pengeluaran akun kamu.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-income/20 bg-income-soft p-3">
            <div className="flex items-center gap-1.5 text-xs text-income">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              Pemasukan
            </div>
            <p className="mt-1.5 truncate text-[15px] font-bold tabular-nums text-income">
              {formatRupiah(data.totals.income)}
            </p>
          </div>
          <div className="rounded-lg border border-line bg-app-bg p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              Pengeluaran
            </div>
            <p className="mt-1.5 truncate text-[15px] font-bold tabular-nums text-ink">
              {formatRupiah(data.totals.expense)}
            </p>
          </div>
          <div className="rounded-lg border border-brand-soft bg-brand-soft/50 p-3">
            <div className="flex items-center gap-1.5 text-xs text-brand-strong">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              Saldo
            </div>
            <p className="mt-1.5 truncate text-[15px] font-bold tabular-nums text-ink">
              {formatRupiah(data.totals.balance)}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
            Alur per bulan
          </p>
          {data.monthly.length === 0 ? (
            <p className="mt-3 rounded-lg bg-app-bg px-3 py-4 text-center text-xs text-muted">
              Belum ada transaksi. Catat pemasukan atau pengeluaran pertama di halaman Tambahkan.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {data.monthly.map((item) => (
                <li key={item.month}>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-xs font-medium text-ink">{formatMonthLabel(item.month)}</p>
                    <p className="text-[11px] tabular-nums text-muted">
                      Saldo {formatAmount(item.balance)}
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line-soft">
                      <div
                        className="h-full rounded-full bg-income"
                        style={{ width: `${Math.round((item.income / maxFlow) * 100)}%` }}
                      />
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line-soft">
                      <div
                        className="h-full rounded-full bg-brand-strong"
                        style={{ width: `${Math.round((item.expense / maxFlow) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-3 text-[11px] tabular-nums">
                    <span className="text-income">+{formatAmount(item.income)}</span>
                    <span className="text-muted">-{formatAmount(item.expense)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Ubah password */}
      <section className="rounded-xl border border-line-soft bg-surface p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-brand-strong" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink">Ubah password</h2>
        </div>
        <p className="mt-1 mb-4 text-xs text-muted">
          Sesi di perangkat lain akan otomatis keluar setelah password diperbarui.
        </p>
        <ChangePasswordForm />
      </section>

      {/* Keluar (hanya di halaman profile) */}
      <section className="rounded-xl border border-line-soft bg-surface p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:p-5">
        <h2 className="text-sm font-semibold text-ink">Keluar dari akun</h2>
        <p className="mt-1 text-xs text-muted">
          Kamu perlu masuk lagi untuk mengakses catatan keuanganmu.
        </p>
        <form action={logoutAction} className="mt-4">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-expense/40 bg-expense-soft px-4 py-2.5 text-sm font-semibold text-expense transition-colors hover:bg-expense/15 md:w-auto"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Keluar
          </button>
        </form>
      </section>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <div className="h-8 w-24 rounded-lg bg-line-soft" />
      <div className="h-36 rounded-xl bg-surface" />
      <div className="h-64 rounded-xl bg-surface" />
      <div className="h-72 rounded-xl bg-surface" />
    </div>
  );
}
