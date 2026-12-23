"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createCategoryAction } from "@/app/actions";
import { initialActionState } from "@/lib/action-state";
import type { TransactionType } from "@/lib/ecash";
import CategoryIcon from "./category-icon";

const palette = [
  "#DC2626",
  "#EA580C",
  "#D97706",
  "#CA8A04",
  "#65A30D",
  "#16A34A",
  "#059669",
  "#0D9488",
  "#0891B2",
  "#2563EB",
  "#4F46E5",
  "#7C3AED",
  "#BE185D",
  "#475569",
  "#1F2937",
];

const iconOptions = [
  "ShoppingBag",
  "ShoppingCart",
  "Store",
  "Utensils",
  "CupSoda",
  "Cookie",
  "Bus",
  "Car",
  "Bike",
  "Plane",
  "Home",
  "Wallet",
  "Banknote",
  "Coins",
  "PiggyBank",
  "HandCoins",
  "HeartPulse",
  "Dumbbell",
  "Gift",
  "Clapperboard",
  "Gamepad2",
  "Music",
  "Tv",
  "Ticket",
  "Package",
];

export default function AddCategoryForm({
  initialType,
  returnTo,
}: {
  initialType: TransactionType;
  returnTo: string;
}) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [selectedColor, setSelectedColor] = useState(palette[0]);
  const [selectedIcon, setSelectedIcon] = useState(iconOptions[0]);
  const [name, setName] = useState("");
  const [state, action, pending] = useActionState(createCategoryAction, initialActionState);

  const nameLabel = type === "INCOME" ? "Nama pemasukan" : "Nama pengeluaran";
  const namePlaceholder = type === "INCOME" ? "Mis. Gaji, Bonus" : "Mis. Makanan, Transportasi";

  return (
    <>
      <div className="-mx-4 -mt-6 min-h-[calc(100dvh-4rem)] bg-surface md:hidden">
        <header className="sticky top-0 z-20 bg-brand px-4 pb-3 pt-3 text-ink">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center">
            <div className="flex justify-start">
              <Link href={returnTo} className="text-sm font-medium text-ink transition-opacity hover:opacity-75">
                Batalkan
              </Link>
            </div>
            <h1 className="text-center text-base font-bold tracking-tight">Tambah Kategori</h1>
            <div />
          </div>
        </header>

        <form action={action} className="space-y-5 px-4 pb-28 pt-5">
          <input type="hidden" name="returnTo" value={returnTo} />
          <input type="hidden" name="colorHex" value={selectedColor} />
          <input type="hidden" name="iconName" value={selectedIcon} />

          <section>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Tipe kategori</p>
            <div className="mt-2 grid grid-cols-2 overflow-hidden rounded-lg border border-ink/20" role="radiogroup" aria-label="Tipe kategori">
              {(["INCOME", "EXPENSE"] as const).map((option) => {
                const active = type === option;
                return (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-center justify-center gap-2 py-2.5 text-sm font-semibold transition-colors ${
                      active ? "bg-ink text-surface" : "bg-surface text-ink"
                    }`}
                  >
                    <input
                      type="radio"
                      name="type"
                      value={option}
                      checked={active}
                      onChange={() => setType(option)}
                      className="sr-only"
                    />
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                        active ? "border-surface" : "border-ink/40"
                      }`}
                      aria-hidden="true"
                    >
                      {active && <span className="h-2 w-2 rounded-full bg-surface" />}
                    </span>
                    {option === "INCOME" ? "Pemasukan" : "Pengeluaran"}
                  </label>
                );
              })}
            </div>
          </section>

          <section>
            <label htmlFor="category-name-mobile" className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              {nameLabel}
            </label>
            <input
              id="category-name-mobile"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={100}
              placeholder={namePlaceholder}
              className="mt-2 w-full rounded-xl border border-line bg-app-bg px-3 py-3 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
            />
          </section>

          <section>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Pilih warna</p>
              <span
                className="h-6 w-6 rounded-full border border-line"
                style={{ backgroundColor: selectedColor }}
                aria-label="Warna terpilih"
              />
            </div>
            <div className="mt-3 -mx-4 overflow-x-auto px-4 pb-1">
              <div className="flex w-max gap-3">
                {palette.map((color) => {
                  const active = selectedColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      aria-label={`Pilih warna ${color}`}
                      aria-pressed={active}
                      onClick={() => setSelectedColor(color)}
                      className={`relative h-10 w-10 shrink-0 rounded-full border-2 transition-transform ${
                        active ? "scale-110 border-ink" : "border-transparent"
                      }`}
                      style={{ backgroundColor: color }}
                    >
                      {active && (
                        <span className="absolute inset-0 m-auto h-3 w-3 rounded-full bg-white/90" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Pilih ikon</p>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {iconOptions.map((icon) => {
                const active = selectedIcon === icon;
                return (
                  <button
                    key={icon}
                    type="button"
                    aria-label={`Pilih ikon ${icon}`}
                    aria-pressed={active}
                    onClick={() => setSelectedIcon(icon)}
                    className={`flex aspect-square items-center justify-center rounded-xl border transition-colors ${
                      active
                        ? "border-brand bg-brand-soft text-brand-strong"
                        : "border-line bg-app-bg text-ink/80 hover:border-brand/60"
                    }`}
                  >
                    <CategoryIcon name={icon} className="h-6 w-6" />
                  </button>
                );
              })}
            </div>
          </section>

          {state.status === "error" && (
            <p className="rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-sm text-expense">
              {state.message}
            </p>
          )}

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line-soft bg-surface/95 px-4 py-3 backdrop-blur">
            <button
              type="submit"
              disabled={pending || !name.trim()}
              className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-brand-strong hover:text-white disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
            >
              {pending ? "Menyimpan..." : "Simpan kategori"}
            </button>
          </div>
        </form>
      </div>

      <div className="hidden md:block">
        <form action={action} className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-line bg-surface p-6">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-line-soft pb-4">
            <Link href={returnTo} className="justify-self-start text-sm font-medium text-muted hover:text-ink">
              Batalkan
            </Link>
            <p className="text-base font-semibold text-ink">Tambah Kategori</p>
            <div />
          </div>

          <input type="hidden" name="returnTo" value={returnTo} />
          <input type="hidden" name="colorHex" value={selectedColor} />
          <input type="hidden" name="iconName" value={selectedIcon} />

          <section>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Tipe kategori</p>
            <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipe kategori">
              {(["INCOME", "EXPENSE"] as const).map((option) => {
                const active = type === option;
                return (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                      active ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-app-bg text-muted hover:text-ink"
                    }`}
                  >
                    <input
                      type="radio"
                      name="type"
                      value={option}
                      checked={active}
                      onChange={() => setType(option)}
                      className="sr-only"
                    />
                    <span className={`h-4 w-4 rounded-full border-2 ${active ? "border-brand-strong bg-brand-strong" : "border-line"}`} aria-hidden="true" />
                    {option === "INCOME" ? "Pemasukan" : "Pengeluaran"}
                  </label>
                );
              })}
            </div>
          </section>

          <section>
            <label htmlFor="category-name" className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              {nameLabel}
            </label>
            <input
              id="category-name"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={100}
              placeholder={namePlaceholder}
              className="mt-2 w-full rounded-xl border border-line bg-app-bg px-3 py-3 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
            />
          </section>

          <section>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Pilih warna</p>
              <span className="text-xs text-muted">Geser untuk lihat semua</span>
            </div>
            <div className="mt-3 overflow-x-auto pb-1">
              <div className="flex w-max gap-3 pr-1">
                {palette.map((color) => {
                  const active = selectedColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      aria-label={`Pilih warna ${color}`}
                      aria-pressed={active}
                      onClick={() => setSelectedColor(color)}
                      className={`relative h-10 w-10 shrink-0 rounded-full border-2 transition-transform ${
                        active ? "scale-110 border-ink" : "border-transparent"
                      }`}
                      style={{ backgroundColor: color }}
                    >
                      {active && <span className="absolute inset-0 m-auto h-3 w-3 rounded-full bg-white/90" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Pilih ikon</p>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {iconOptions.map((icon) => {
                const active = selectedIcon === icon;
                return (
                  <button
                    key={icon}
                    type="button"
                    aria-label={`Pilih ikon ${icon}`}
                    aria-pressed={active}
                    onClick={() => setSelectedIcon(icon)}
                    className={`flex aspect-square items-center justify-center rounded-xl border transition-colors ${
                      active ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-app-bg text-ink/80 hover:border-brand/60"
                    }`}
                  >
                    <CategoryIcon name={icon} className="h-6 w-6" />
                  </button>
                );
              })}
            </div>
          </section>

          {state.status === "error" && (
            <p className="rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-sm text-expense">
              {state.message}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-line-soft pt-4">
            <Link href={returnTo} className="text-sm text-muted hover:text-ink">
              Batal
            </Link>
            <button
              type="submit"
              disabled={pending || !name.trim()}
              className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:bg-line"
            >
              {pending ? "Menyimpan..." : "Simpan kategori"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
