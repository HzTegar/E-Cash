"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { createCategoryAction, createTransactionAction } from "@/app/actions";
import { initialActionState } from "@/lib/action-state";
import type { Category, TransactionType } from "@/lib/ecash";
import CategoryIcon from "./category-icon";

const iconOptions = [
  "ShoppingBag",
  "Utensils",
  "CupSoda",
  "Bus",
  "HeartPulse",
  "Gift",
  "Wallet",
  "Coins",
  "Package",
  "Plus",
];

const palette = [
  "#0E7490",
  "#059669",
  "#2563EB",
  "#7C3AED",
  "#DC2626",
  "#D97706",
  "#0891B2",
  "#16A34A",
  "#EA580C",
  "#4F46E5",
  "#BE185D",
  "#65A30D",
  "#9333EA",
  "#0284C7",
  "#CA8A04",
  "#475569",
];

function pickAvailableColor(used: Set<string>, preferred?: string): string {
  const pref = preferred?.toUpperCase();
  if (pref && !used.has(pref)) return pref;
  for (const c of palette) {
    if (!used.has(c.toUpperCase())) return c;
  }
  // fallback: generate a hue-spaced color
  for (let i = 0; i < 360; i += 23) {
    const h = i / 360;
    const sVal = 0.65;
    const lVal = 0.45;
    const k = (n: number) => (n + h * 12) % 12;
    const a = sVal * Math.min(lVal, 1 - lVal);
    const f = (n: number) => lVal - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0").toUpperCase();
    const hex = "#" + toHex(f(0)) + toHex(f(8)) + toHex(f(4));
    if (!used.has(hex)) return hex;
  }
  return palette[0];
}

export default function AddTransactionForm({
  categories,
  today,
}: {
  categories: Category[];
  today: string;
}) {
  const router = useRouter();
  const [type, setType] = useState<TransactionType>("EXPENSE");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [newCategoryColor, setNewCategoryColor] = useState(palette[0]);

  const [transactionState, transactionAction, transactionPending] = useActionState(
    createTransactionAction,
    initialActionState,
  );
  const [categoryPending, startCategoryTransition] = useTransition();
  const [categoryError, setCategoryError] = useState("");
  const categoryFormRef = useRef<HTMLFormElement>(null);
  const noteInputRef = useRef<HTMLInputElement>(null);
  const prevCategoryIdRef = useRef<number | null>(null);

  const visibleCategories = categories.filter((category) => category.type === type);
  const activeCategory =
    visibleCategories.find((category) => category.id === selectedId) ?? null;
  const activeCategoryId = activeCategory?.id ?? null;

  useEffect(() => {
    if (activeCategoryId !== null && prevCategoryIdRef.current === null) {
      noteInputRef.current?.focus();
    }
    prevCategoryIdRef.current = activeCategoryId;
  }, [activeCategoryId]);

  function changeType(next: TransactionType) {
    setType(next);
    setSelectedId(null);
    setNote("");
    setAmount("");
    if (next !== "EXPENSE") setShowCategoryForm(false);
  }

  function handleCategorySelect(categoryId: number) {
    setSelectedId(categoryId);
  }

  function openCategoryForm() {
    const used = new Set(
      categories.filter((c) => c.type === "EXPENSE").map((c) => c.colorHex.toUpperCase()),
    );
    setNewCategoryColor(pickAvailableColor(used));
    setShowCategoryForm(true);
  }

  function handleCategorySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setCategoryError("");

    startCategoryTransition(async () => {
      const result = await createCategoryAction(initialActionState, formData);
      if (result.status === "success") {
        categoryFormRef.current?.reset();
        setShowCategoryForm(false);
        router.refresh();
      } else if (result.status === "error") {
        setCategoryError(result.message);
      }
    });
  }

  const canSubmit =
    Boolean(activeCategoryId) && Number(amount) > 0 && date.length === 10 && !transactionPending;

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-line bg-surface p-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
          Tipe transaksi
        </p>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg border border-line bg-app-bg p-1">
          {(["EXPENSE", "INCOME"] as const).map((option) => {
            const active = type === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => changeType(option)}
                className={`rounded-lg py-2 text-sm font-medium transition-colors duration-150 ${
                  active ? "bg-brand text-white" : "text-muted hover:text-ink"
                }`}
              >
                {option === "EXPENSE" ? "Pengeluaran" : "Pemasukan"}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-4">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
            Pilih kategori
          </p>
          <p className="text-xs text-muted">
            {activeCategory ? (
              <span className="text-ink">
                Dipilih: <span className="font-medium">{activeCategory.name}</span>
              </span>
            ) : (
              "Ketuk satu ikon"
            )}
          </p>
        </div>

        {visibleCategories.length === 0 && type === "INCOME" && (
          <p className="mb-3 rounded-lg border border-line bg-app-bg px-3 py-2 text-sm text-muted">
            Belum ada kategori pemasukan.
          </p>
        )}

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {visibleCategories.map((category) => {
            const selected = category.id === activeCategoryId;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={selected}
                onClick={() => handleCategorySelect(category.id)}
                className={`flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-xl border p-2 text-xs font-medium transition-colors duration-150 ${
                  selected
                    ? "border-brand bg-brand-soft text-brand-strong"
                    : "border-line bg-surface text-muted hover:border-brand hover:text-ink"
                }`}
              >
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: `${category.colorHex}1A`,
                    color: category.colorHex,
                  }}
                >
                  <CategoryIcon name={category.iconName} className="h-[18px] w-[18px]" />
                </span>
                <span className="w-full truncate text-center">{category.name}</span>
              </button>
            );
          })}

          {type === "EXPENSE" &&
            (showCategoryForm ? (
              <form
                ref={categoryFormRef}
                onSubmit={handleCategorySubmit}
                className="col-span-3 space-y-3 rounded-xl border border-dashed border-brand bg-brand-soft/40 p-3 sm:col-span-4"
              >
                <input type="hidden" name="type" value="EXPENSE" />
                <label className="block text-xs font-normal text-muted">
                  Nama kategori
                  <input
                    name="name"
                    required
                    maxLength={100}
                    placeholder="Mis. Sekolah"
                    className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
                  />
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-normal text-muted">
                    Ikon
                    <select
                      name="iconName"
                      defaultValue="Package"
                      className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand-strong"
                    >
                      {iconOptions.map((icon) => (
                        <option key={icon} value={icon}>
                          {icon}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-normal text-muted">
                    Warna
                    <div className="mt-1 flex items-center gap-2">
                      <span
                        className="h-9 w-9 shrink-0 rounded-lg border border-line"
                        style={{ backgroundColor: newCategoryColor }}
                        aria-hidden="true"
                      />
                      <select
                        name="colorHex"
                        value={newCategoryColor}
                        onChange={(e) => setNewCategoryColor(e.target.value)}
                        className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand-strong"
                      >
                        {palette.map((color) => {
                          const used = categories.some(
                            (c) =>
                              c.type === "EXPENSE" &&
                              c.colorHex.toUpperCase() === color.toUpperCase(),
                          );
                          const taken = used && color.toUpperCase() !== newCategoryColor.toUpperCase();
                          return (
                            <option key={color} value={color}>
                              {color}{taken ? " (sudah dipakai)" : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <span className="mt-1 block text-[11px] text-muted">
                      Warna yang sudah dipakai kategori lain ditandai.
                    </span>
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={categoryPending}
                    className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-strong disabled:cursor-not-allowed disabled:bg-line"
                  >
                    Simpan kategori
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCategoryForm(false)}
                    className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink"
                  >
                    Batal
                  </button>
                </div>
                {categoryError && <p className="text-xs text-expense">{categoryError}</p>}
              </form>
            ) : (
              <button
                type="button"
                onClick={openCategoryForm}
                className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-brand bg-brand-soft/30 p-2 text-xs font-medium text-brand-strong transition-colors duration-150 hover:bg-brand-soft"
              >
                <CategoryIcon name="Plus" className="h-[22px] w-[22px]" />
                Tambah Kategori
              </button>
            ))}
        </div>
      </section>

      <form id="transaction-form" action={transactionAction} className=
       "space-y-5">
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="categoryId" value={activeCategoryId ?? ""} />

        {!activeCategory ? (
          <div>
          </div>
        ) : (
          <section className="rounded-xl border border-line bg-surface p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              Detail transaksi
            </p>

            <label htmlFor="note" className="mt-3 block text-xs font-normal text-muted">
              Catatan
              <input
                ref={noteInputRef}
                id="note"
                name="note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={255}
                placeholder={
                  type === "EXPENSE" ? "Contoh: makan siang" : "Contoh: uang saku"
                }
                className="mt-2 w-full rounded-lg border border-line bg-app-bg px-3 py-2.5 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
              />
            </label>

            <label htmlFor="amount" className="mt-4 block text-xs font-normal text-muted">
              Nominal Rupiah
              <div className="mt-2 flex items-center rounded-lg border border-line bg-app-bg focus-within:border-brand-strong">
                <span className="px-3 text-sm font-medium text-muted">Rp</span>
                <input
                  id="amount"
                  name="amount"
                  type="text"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  enterKeyHint="done"
                  placeholder="0"
                  required
                  className="w-full bg-transparent py-2.5 pr-3 text-right text-sm font-semibold tabular-nums text-ink outline-none placeholder:font-normal placeholder:text-muted/60"
                />
              </div>
              <span className="mt-1.5 block text-[11px] text-muted">
                Angka saja, tanpa titik atau koma.
              </span>
            </label>

            <label htmlFor="date" className="mt-4 block text-xs font-normal text-muted">
              Tanggal
              <input
                id="date"
                name="date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
                className="mt-2 w-full rounded-lg border border-line bg-app-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-brand-strong"
              />
            </label>
          </section>
        )}
      </form>

      {transactionState.status === "error" && (
        <p className="rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-sm text-expense">
          {transactionState.message}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <Link href="/riwayat" className="text-sm text-muted hover:text-ink">
          Batal
        </Link>
        <button
          type="submit"
          form="transaction-form"
          disabled={!canSubmit}
          className="rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-strong disabled:cursor-not-allowed disabled:bg-line"
        >
          Simpan transaksi
        </button>
      </div>
    </div>
  );
}
