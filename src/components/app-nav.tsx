"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clock,
  PieChart,
  Plus,
  FileText,
  User,
  type LucideIcon,
} from "lucide-react";

const items: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/riwayat", label: "Riwayat", icon: Clock },
  { href: "/grafik", label: "Grafik", icon: PieChart },
  { href: "/tambah", label: "Tambahkan", icon: Plus },
  { href: "/laporan", label: "Laporan", icon: FileText },
  { href: "/profile", label: "Profile", icon: User },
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
      <style jsx global>{`
        :root {
          --nav-accent: #38bdf8;
          --nav-accent-soft: #e0f2fe;
          --nav-accent-text: #0284c7;
        }
        @keyframes navPopUp {
          0% {
            transform: translateY(4px) scale(0.86);
          }
          65% {
            transform: translateY(-20px) scale(1.06);
          }
          100% {
            transform: translateY(-16px) scale(1);
          }
        }
        .nav-orb-pop {
          animation: navPopUp 380ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }
      `}</style>

      {/* Desktop Header */}
      <header className="sticky top-0 z-20 hidden border-b border-[#38BDF8]/20 bg-white/95 backdrop-blur md:block">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4">
          <Link
            href="/riwayat"
            prefetch={true}
            className="flex items-center gap-2 text-sm font-semibold text-slate-900"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: "#38BDF8" }}
            />
            E-Cash
          </Link>
          <nav aria-label="Navigasi utama" className="flex items-center gap-1">
            {items.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  aria-current={active ? "page" : undefined}
                  style={
                    active
                      ? {
                          backgroundColor: "#38BDF8",
                          boxShadow: "0 4px 12px rgba(56, 189, 248, 0.35)",
                        }
                      : undefined
                  }
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
                    active
                      ? "text-white"
                      : "text-slate-600 hover:bg-[#38BDF8]/10 hover:text-[#0284c7]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Navigasi utama"
        style={{
          boxShadow: "0 -6px 24px rgba(56, 189, 248, 0.14)",
        }}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-[#38BDF8]/20 bg-white md:hidden"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-5 items-end px-1 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-1.5">
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                aria-current={active ? "page" : undefined}
                className="group relative flex flex-col items-center justify-end pt-2 text-[11px] font-medium focus:outline-none"
              >
                <span
                  style={
                    active
                      ? {
                          backgroundColor: "#38BDF8",
                          boxShadow: "0 10px 22px rgba(56, 189, 248, 0.42)",
                        }
                      : undefined
                  }
                  className={`relative flex h-12 w-12 items-center justify-center rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-90 ${
                    active
                      ? "nav-orb-pop -mb-3 -translate-y-4 text-white ring-4 ring-white"
                      : "mb-0.5 translate-y-0 bg-transparent text-slate-500 group-hover:-translate-y-1 group-hover:bg-[#38BDF8]/12 group-hover:text-[#0284c7] group-active:scale-90"
                  }`}
                >
                  <Icon
                    className={active ? "h-6 w-6 stroke-[2.4]" : "h-5 w-5"}
                    aria-hidden="true"
                  />
                </span>

                <span
                  style={active ? { color: "#0284c7" } : undefined}
                  className={`mt-1 leading-tight transition-all duration-200 ${
                    active
                      ? "font-semibold"
                      : "text-slate-500 group-hover:text-[#0284c7]"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
