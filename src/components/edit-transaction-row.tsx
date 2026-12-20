"use client";

import { useActionState, useState, type FormEvent } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { deleteTransactionAction, updateTransactionAction } from "@/app/actions";
import { initialActionState } from "@/lib/action-state";
import type { Category, Transaction, TransactionType } from "@/lib/ecash";
import { formatRupiah, formatShortDate } from "@/lib/format";
import CategoryIcon from "./category-icon";

export default function EditTransactionRow({
  transaction,
  categories,
  month,
}: {
  transaction: Transaction;
  categories: Category[];
  month: string;
}) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<TransactionType>(transaction.type);
  const [categoryId, setCategoryId] = useState(transaction.categoryId);
  const [amount, setAmount] = useState(String(transaction.amount));
  const [date, setDate] = useState(transaction.date);
  const [note, setNote] = useState(transaction.note ?? "");
  const [state, action, pending] = useActionState(
    updateTransactionAction,
    initialActionState,
  );

  const visibleCategories = categories.filter((category) => category.type === type);
  const activeCategoryId =
    visibleCategories.find((category) => category.id === categoryId)?.id ??
    visibleCategories[0]?.id ??
    null;
  const isIncome = transaction.type === "INCOME";

  function changeType(next: TransactionType) {
    setType(next);
    setCategoryId(categories.find((category) => category.type === next)?.id ?? 0);
  }

  function confirmDelete(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("Hapus transaksi ini?")) event.preventDefault();
  }

  return (
    <div>
      <article className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: `${transaction.colorHex}1A`,
            color: transaction.colorHex,
          }}
        >
          <CategoryIcon name={transaction.iconName} className="h-[22px] w-[22px]" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">
            {transaction.categoryName}
          </p>
          <p className="truncate text-xs text-muted">
            {formatShortDate(transaction.date)} ·{" "}
            {transaction.note || (isIncome ? "Pemasukan" : "Pengeluaran")}
          </p>
        </div>
        <p
          className={`shrink-0 text-sm font-semibold tabular-nums ${
            isIncome ? "text-income" : "text-expense"
          }`}
        >
          {isIncome ? "+" : "-"}
          {formatRupiah(transaction.amount)}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Ubah transaksi"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-brand-soft hover:text-brand-strong"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <form action={deleteTransactionAction} onSubmit={confirmDelete}>
            <input type="hidden" name="id" value={transaction.id} />
            <input type="hidden" name="month" value={month} />
            <button
              type="submit"
              aria-label="Hapus transaksi"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-expense-soft hover:text-expense"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </form>
        </div>
      </article>

      {open && (
        <form
          action={action}
          className="mt-2 space-y-3 rounded-xl border border-line bg-surface p-3"
        >
          <input type="hidden" name="id" value={transaction.id} />
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="categoryId" value={activeCategoryId ?? ""} />

          <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-app-bg p-1">
            {(["EXPENSE", "INCOME"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={type === option}
                onClick={() => changeType(option)}
                className={`rounded-lg py-1.5 text-sm font-medium transition-colors duration-150 ${
                  type === option ? "bg-brand text-white" : "text-muted"
                }`}
              >
                {option === "EXPENSE" ? "Pengeluaran" : "Pemasukan"}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs text-muted">
              Nominal
              <input
                name="amount"
                value={amount}
                onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))}
                inputMode="numeric"
                required
                className="mt-1 w-full rounded-lg border border-line bg-app-bg px-3 py-2 text-sm tabular-nums text-ink outline-none focus:border-brand-strong"
              />
            </label>
            <label className="text-xs text-muted">
              Kategori
              <select
                value={activeCategoryId ?? ""}
                onChange={(event) => setCategoryId(Number(event.target.value))}
                className="mt-1 w-full rounded-lg border border-line bg-app-bg px-3 py-2 text-sm text-ink outline-none focus:border-brand-strong"
              >
                {visibleCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-muted">
              Tanggal
              <input
                name="date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-line bg-app-bg px-3 py-2 text-sm text-ink outline-none focus:border-brand-strong"
              />
            </label>
            <label className="text-xs text-muted">
              Catatan
              <input
                name="note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={255}
                placeholder="Opsional"
                className="mt-1 w-full rounded-lg border border-line bg-app-bg px-3 py-2 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
              />
            </label>
          </div>

          {state.status === "error" && (
            <p className="rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-xs text-expense">
              {state.message}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={pending || !activeCategoryId || Number(amount) <= 0}
              className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-strong disabled:cursor-not-allowed disabled:bg-line"
            >
              Simpan perubahan
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
