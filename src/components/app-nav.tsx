"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, PieChart, Plus, FileText, LogOut, type LucideIcon } from "lucide-react";
import { logoutAction } from "@/app/actions";

const items: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/tambah", label: "Tambahkan", icon: Plus },
  { href: "/riwayat", label: "Riwayat", icon: Clock },
  { href: "/grafik", label: "Grafik", icon: PieChart },
  { href: "/laporan", label: "Laporan", icon: FileText },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AppNav() {
  const pathname = usePathname();
  const hideNav = pathname === "/login" || pathname === "/register";
  if (hideNav) return null;

  return (
    <>
      <header className="sticky top-0 z-20 hidden border-b border-line bg-surface md:block">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4">
          <Link href="/riwayat" className="text-sm font-semibold text-ink">
            E-Cash
          </Link>
          <div className="flex items-center gap-2">
            <nav aria-label="Navigasi utama" className="flex items-center gap-1">
              {items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                      active
                        ? "bg-brand-soft text-brand-strong"
                        : "text-muted hover:bg-brand-soft/50 hover:text-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors duration-150 hover:bg-expense-soft hover:text-expense"
                aria-label="Keluar"
                title="Keluar"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden lg:inline">Keluar</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface md:hidden"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-5">
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 border-t-2 py-2.5 text-[11px] font-medium transition-colors duration-150 ${
                  active
                    ? "border-brand-strong text-brand-strong"
                    : "border-transparent text-muted"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
          <form action={logoutAction} className="contents">
            <button
              type="submit"
              className="flex flex-col items-center gap-1 border-t-2 border-transparent py-2.5 text-[11px] font-medium text-muted transition-colors duration-150 hover:text-expense"
              aria-label="Keluar"
            >
              <LogOut className="h-5 w-5" />
              Keluar
            </button>
          </form>
        </div>
      </nav>
    </>
  );
}
