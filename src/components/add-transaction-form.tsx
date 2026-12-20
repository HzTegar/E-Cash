"use client";

import { Calendar, Check, Delete } from "lucide-react";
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
import { createCategoryAction, createTransactionAction, updateTransactionAction } from "@/app/actions";
import { initialActionState } from "@/lib/action-state";
import type { Category, Transaction, TransactionType } from "@/lib/ecash";
import { formatAmount, formatShortDate } from "@/lib/format";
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

function evaluateExpression(raw: string): number {
  const cleaned = raw.replace(/[+-]+$/, "");
  if (!cleaned) return 0;
  const tokens = cleaned.match(/[+-]?\d+/g);
  if (!tokens) return 0;
  let total = 0;
  for (const token of tokens) {
    total += Number(token);
  }
  return Math.max(0, Math.round(total));
}

function formatExpressionDisplay(raw: string): string {
  if (!raw) return "0";
  return raw.replace(/\d+/g, (digits) => formatAmount(Number(digits)));
}

type Props = {
  categories: Category[];
  today: string;
  transaction?: Transaction;
  returnMonth?: string;
};

export default function AddTransactionForm({
  categories,
  today,
  transaction,
  returnMonth,
}: Props) {
  const router = useRouter();
  const isEdit = Boolean(transaction);
  const backHref = `/riwayat?month=${returnMonth ?? (transaction ? transaction.date.slice(0, 7) : today.slice(0, 7))}`;

  const [type, setType] = useState<TransactionType>(transaction?.type ?? "EXPENSE");
  const [selectedId, setSelectedId] = useState<number | null>(transaction?.categoryId ?? null);
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : "");
  const [expression, setExpression] = useState(transaction ? String(transaction.amount) : "");
  const [date, setDate] = useState(transaction?.date ?? today);
  const [note, setNote] = useState(transaction?.note ?? "");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [newCategoryColor, setNewCategoryColor] = useState(palette[0]);

  const [transactionState, transactionAction, transactionPending] = useActionState(
    isEdit ? updateTransactionAction : createTransactionAction,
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
    if (
      activeCategoryId !== null &&
      prevCategoryIdRef.current === null &&
      window.matchMedia("(min-width: 768px)").matches
    ) {
      noteInputRef.current?.focus();
    }
    prevCategoryIdRef.current = activeCategoryId;
  }, [activeCategoryId]);

  function changeType(next: TransactionType) {
    setType(next);
    setSelectedId(null);
    setNote("");
    setAmount("");
    setExpression("");
    if (next !== "EXPENSE") setShowCategoryForm(false);
  }

  function handleCategorySelect(categoryId: number) {
    setSelectedId(categoryId);
  }

  function appendDigit(digit: string) {
    const next = expression === "0" ? digit : `${expression}${digit}`;
    setExpression(next);
    setAmount(String(evaluateExpression(next)));
  }

  function appendOperator(op: "+" | "-") {
    if (!expression) return;
    const next = /[+-]$/.test(expression) ? `${expression.slice(0, -1)}${op}` : `${expression}${op}`;
    setExpression(next);
  }

  function handleBackspace() {
    const next = expression.slice(0, -1);
    setExpression(next);
    setAmount(next ? String(evaluateExpression(next)) : "");
  }

  function handleDesktopAmountChange(value: string) {
    const digits = value.replace(/\D/g, "");
    setAmount(digits);
    setExpression(digits);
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

  const computedAmount = Number(amount);
  const canSubmit =
    Boolean(activeCategoryId) && computedAmount > 0 && date.length === 10 && !transactionPending;
  const dateLabel = date === today ? "Hari ini" : formatShortDate(date);

  return (
    <>
      {/* ==================== MOBILE LAYOUT ==================== */}
      <div className="-mx-4 -mt-6 min-h-[calc(100dvh-4rem)] bg-surface md:hidden">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-brand px-4 pb-3 pt-3 text-ink">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center">
            <div className="flex justify-start">
              <Link
                href={backHref}
                className="text-sm font-medium text-ink transition-opacity hover:opacity-75"
              >
                Batalkan
              </Link>
            </div>
            <h1 className="text-center text-base font-bold tracking-tight">
              {isEdit ? "Edit" : "Tambahkan"}
            </h1>
            <div />
          </div>

          <div
            className="mt-3 grid grid-cols-2 overflow-hidden rounded-lg border border-ink"
            role="radiogroup"
            aria-label="Tipe transaksi"
          >
            {(["EXPENSE", "INCOME"] as const).map((option) => {
              const active = type === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => changeType(option)}
                  className={`py-1.5 text-sm font-semibold transition-colors duration-150 ${
                    active ? "bg-ink text-surface" : "bg-transparent text-ink"
                  }`}
                >
                  {option === "EXPENSE" ? "Pengeluaran" : "Pemasukan"}
                </button>
              );
            })}
          </div>
        </header>

        {/* 4-column Circular Category Grid */}
        <div className={`px-4 pt-5 ${activeCategory ? "pb-[22rem]" : "pb-24"}`}>
          {visibleCategories.length === 0 && type === "INCOME" && (
            <p className="mb-4 rounded-lg border border-line bg-app-bg px-3 py-2 text-center text-xs text-muted">
              Belum ada kategori pemasukan.
            </p>
          )}

          <div className="grid grid-cols-4 gap-x-2 gap-y-5">
            {visibleCategories.map((category) => {
              const selected = category.id === activeCategoryId;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleCategorySelect(category.id)}
                  className="flex flex-col items-center gap-2 text-center"
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full transition-colors duration-150 ${
                      selected
                        ? "bg-brand text-ink"
                        : "bg-app-bg text-ink/80 hover:bg-brand-soft"
                    }`}
                  >
                    <CategoryIcon name={category.iconName} className="h-6 w-6" />
                  </span>
                  <span className="w-full truncate text-xs font-medium text-ink">
                    {category.name}
                  </span>
                </button>
              );
            })}

            {type === "EXPENSE" && !showCategoryForm && (
              <button
                type="button"
                onClick={openCategoryForm}
                className="flex flex-col items-center gap-2 text-center"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-app-bg text-ink/80 transition-colors duration-150 hover:bg-brand-soft">
                  <CategoryIcon name="Plus" className="h-6 w-6" />
                </span>
                <span className="w-full truncate text-xs font-medium text-ink">
                  Tambah
                </span>
              </button>
            )}
          </div>

          {type === "EXPENSE" && showCategoryForm && (
            <form
              onSubmit={handleCategorySubmit}
              className="mt-5 space-y-3 rounded-xl border border-dashed border-brand bg-brand-soft/40 p-3"
            >
              <input type="hidden" name="type" value="EXPENSE" />
              <label className="block text-xs text-muted">
                Nama kategori
                <input
                  name="name"
                  required
                  maxLength={100}
                  placeholder="Mis. Sekolah"
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-muted">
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
                <label className="block text-xs text-muted">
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
                      className="w-full rounded-lg border border-line bg-surface px-2 py-2 text-xs text-ink outline-none focus:border-brand-strong"
                    >
                      {palette.map((color) => (
                        <option key={color} value={color}>
                          {color}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={categoryPending}
                  className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-ink transition-colors duration-150 hover:bg-brand-strong hover:text-white disabled:cursor-not-allowed disabled:bg-line"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => setShowCategoryForm(false)}
                  className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-muted hover:text-ink"
                >
                  Batal
                </button>
              </div>
              {categoryError && <p className="text-xs text-expense">{categoryError}</p>}
            </form>
          )}
        </div>

        {/* Bottom-docked Numpad Sheet (shown after selecting a category) */}
        {activeCategory && (
          <form
            action={transactionAction}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-line-soft bg-app-bg px-2 pb-3 pt-2 shadow-[0_-4px_20px_rgba(15,23,42,0.08)]"
          >
            {isEdit && transaction && (
              <input type="hidden" name="id" value={transaction.id} />
            )}
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="categoryId" value={activeCategoryId ?? ""} />
            <input type="hidden" name="amount" value={computedAmount > 0 ? String(computedAmount) : ""} />

            {transactionState.status === "error" && (
              <p className="mb-2 rounded-lg border border-expense/30 bg-expense-soft px-3 py-1.5 text-xs text-expense">
                {transactionState.message}
              </p>
            )}

            {/* Category indicator + Live Amount Display */}
            <div className="flex items-center justify-between gap-3 px-1 pb-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-line-soft text-ink/80">
                  <CategoryIcon name={activeCategory.iconName} className="h-4 w-4" />
                </span>
                <span className="truncate text-xs font-medium text-muted">
                  {activeCategory.name}
                </span>
              </div>
              <p className="shrink-0 text-right text-2xl font-semibold leading-none tabular-nums text-ink">
                {formatExpressionDisplay(expression)}
              </p>
            </div>

            {/* Note Input */}
            <div className="mb-2 flex items-center gap-2 rounded-lg bg-surface px-3 py-2">
              <span className="shrink-0 text-xs font-medium text-muted">Catatan :</span>
              <input
                name="note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={255}
                placeholder="Masukkan catatan..."
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/60"
              />
            </div>

            {/* 4x4 Calculator Keypad */}
            <div className="grid grid-cols-4 gap-1.5">
              {["7", "8", "9"].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => appendDigit(digit)}
                  className="flex h-12 items-center justify-center rounded-lg bg-surface text-lg font-medium tabular-nums text-ink active:bg-brand-soft"
                >
                  {digit}
                </button>
              ))}
              <label className="relative flex h-12 cursor-pointer items-center justify-center gap-1 rounded-lg bg-surface px-1 text-xs font-medium text-brand-strong active:bg-brand-soft">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{dateLabel}</span>
                <input
                  name="date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                  aria-label="Pilih tanggal transaksi"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>

              {["4", "5", "6"].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => appendDigit(digit)}
                  className="flex h-12 items-center justify-center rounded-lg bg-surface text-lg font-medium tabular-nums text-ink active:bg-brand-soft"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                aria-label="Tambah nominal"
                onClick={() => appendOperator("+")}
                className="flex h-12 items-center justify-center rounded-lg bg-surface text-xl font-medium text-ink active:bg-brand-soft"
              >
                +
              </button>

              {["1", "2", "3"].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => appendDigit(digit)}
                  className="flex h-12 items-center justify-center rounded-lg bg-surface text-lg font-medium tabular-nums text-ink active:bg-brand-soft"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                aria-label="Kurang nominal"
                onClick={() => appendOperator("-")}
                className="flex h-12 items-center justify-center rounded-lg bg-surface text-xl font-medium text-ink active:bg-brand-soft"
              >
                −
              </button>

              <button
                type="button"
                onClick={() => appendDigit("0")}
                className="flex h-12 items-center justify-center rounded-lg bg-surface text-lg font-medium tabular-nums text-ink active:bg-brand-soft"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => appendDigit("000")}
                className="flex h-12 items-center justify-center rounded-lg bg-surface text-base font-medium tabular-nums text-ink active:bg-brand-soft"
              >
                000
              </button>
              <button
                type="button"
                aria-label="Hapus digit"
                onClick={handleBackspace}
                className="flex h-12 items-center justify-center rounded-lg bg-surface text-ink active:bg-brand-soft"
              >
                <Delete className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="submit"
                aria-label={isEdit ? "Simpan perubahan" : "Simpan transaksi"}
                disabled={!canSubmit}
                className={`flex h-12 items-center justify-center rounded-lg transition-colors duration-150 ${
                  canSubmit
                    ? "bg-brand text-ink active:bg-brand-strong active:text-white"
                    : "cursor-not-allowed bg-line-soft text-muted"
                }`}
              >
                <Check className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ==================== DESKTOP LAYOUT (unchanged) ==================== */}
      <div className="hidden space-y-5 md:block">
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

          <div className="grid grid-cols-4 gap-2">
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
                  className="col-span-4 space-y-3 rounded-xl border border-dashed border-brand bg-brand-soft/40 p-3"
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
                  <div className="grid grid-cols-2 gap-3">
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
                            const taken =
                              used && color.toUpperCase() !== newCategoryColor.toUpperCase();
                            return (
                              <option key={color} value={color}>
                                {color}
                                {taken ? " (sudah dipakai)" : ""}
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

        <form id="transaction-form" action={transactionAction} className="space-y-5">
          {isEdit && transaction && (
            <input type="hidden" name="id" value={transaction.id} />
          )}
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="categoryId" value={activeCategoryId ?? ""} />

          {activeCategory && (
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
                    onChange={(event) => handleDesktopAmountChange(event.target.value)}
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
          <Link href={backHref} className="text-sm text-muted hover:text-ink">
            Batal
          </Link>
          <button
            type="submit"
            form="transaction-form"
            disabled={!canSubmit}
            className="rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-strong disabled:cursor-not-allowed disabled:bg-line"
          >
            {isEdit ? "Simpan perubahan" : "Simpan transaksi"}
          </button>
        </div>
      </div>
    </>
  );
}
