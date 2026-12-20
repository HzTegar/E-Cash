"use client";

import { useActionState, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { deleteTransactionAction, updateTransactionAction } from "@/app/actions";
import { initialActionState } from "@/lib/action-state";
import type { Category, Transaction, TransactionType } from "@/lib/ecash";
import { formatDateLabel, formatRupiah } from "@/lib/format";
import CategoryIcon from "./category-icon";

export type DialogMode = "detail" | "edit";

function confirmDelete(event: FormEvent<HTMLFormElement>) {
  if (!window.confirm("Hapus transaksi ini?")) event.preventDefault();
}

function TransactionEditForm({
  transaction,
  categories,
  month,
  onCancel,
  onSaved,
}: {
  transaction: Transaction;
  categories: Category[];
  month: string;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [type, setType] = useState<TransactionType>(transaction.type);
  const [categoryId, setCategoryId] = useState(transaction.categoryId);
  const [amount, setAmount] = useState(String(transaction.amount));
  const [date, setDate] = useState(transaction.date);
  const [note, setNote] = useState(transaction.note ?? "");
  const [state, action, pending] = useActionState(
    updateTransactionAction,
    initialActionState,
  );
  const wasPendingRef = useRef(false);

  const visibleCategories = categories.filter((category) => category.type === type);
  const activeCategoryId =
    visibleCategories.find((category) => category.id === categoryId)?.id ??
    visibleCategories[0]?.id ??
    null;

  useEffect(() => {
    if (wasPendingRef.current && !pending && state.status !== "error") {
      onSaved();
    }
    wasPendingRef.current = pending;
  }, [pending, state.status, onSaved]);

  function changeType(next: TransactionType) {
    setType(next);
    setCategoryId(categories.find((category) => category.type === next)?.id ?? 0);
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={transaction.id} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="categoryId" value={activeCategoryId ?? ""} />
      <input type="hidden" name="month" value={month} />

      <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-app-bg p-1">
        {(["EXPENSE", "INCOME"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={type === option}
            onClick={() => changeType(option)}
            className={`rounded-lg py-1.5 text-sm font-medium transition-colors duration-150 ${
              type === option ? "bg-brand text-white" : "text-muted hover:text-ink"
            }`}
          >
            {option === "EXPENSE" ? "Pengeluaran" : "Pemasukan"}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <label className="block text-xs text-muted">
          Nominal
          <input
            name="amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            required
            autoFocus
            className="mt-1 w-full rounded-lg border border-line bg-app-bg px-3 py-2 text-sm tabular-nums text-ink outline-none focus:border-brand-strong"
          />
        </label>

        <label className="block text-xs text-muted">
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

        <label className="block text-xs text-muted">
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

        <label className="block text-xs text-muted">
          Catatan
          <textarea
            name="note"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={255}
            placeholder="Opsional"
            className="mt-1 w-full resize-none rounded-lg border border-line bg-app-bg px-3 py-2 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
          />
        </label>
      </div>

      {state.status === "error" && (
        <p className="rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-xs text-expense">
          {state.message}
        </p>
      )}

      <div className="flex items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-line px-3 py-2.5 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={pending || !activeCategoryId || Number(amount) <= 0}
          className="flex-1 rounded-xl bg-brand px-3 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-strong disabled:cursor-not-allowed disabled:bg-line"
        >
          {pending ? "Menyimpan..." : "Simpan"}
        </button>
      </div>
    </form>
  );
}

export default function TransactionDetailDialog({
  open,
  mode,
  onModeChange,
  transaction,
  categories,
  month,
  onClose,
}: {
  open: boolean;
  mode: DialogMode;
  onModeChange: (mode: DialogMode) => void;
  transaction: Transaction;
  categories: Category[];
  month: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const transactionKey = `${transaction.id}-${transaction.type}-${transaction.categoryId}-${transaction.amount}-${transaction.date}-${transaction.note ?? ""}`;
  const lastTransactionKeyRef = useRef(transactionKey);

  const isIncome = transaction.type === "INCOME";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (lastTransactionKeyRef.current !== transactionKey) {
      lastTransactionKeyRef.current = transactionKey;
      const dialog = dialogRef.current;
      if (dialog?.open) dialog.close();
    }
  }, [transactionKey]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) dialog.close();
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  function handleDialogClose() {
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = "";
    onModeChange("detail");
    onClose();
  }

  function handleCloseClick() {
    dialogRef.current?.close();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="relative p-5">
        <button
          type="button"
          onClick={handleCloseClick}
          aria-label="Tutup detail transaksi"
          className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-app-bg hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {mode === "detail" ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center pt-1 text-center">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: `${transaction.colorHex}1A`,
                  color: transaction.colorHex,
                }}
              >
                <CategoryIcon name={transaction.iconName} className="h-7 w-7" />
              </div>

              <h1 id={titleId} className="mt-3 text-lg font-semibold leading-snug text-ink">
                {transaction.categoryName}
              </h1>

              <span
                className={`mt-1.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  isIncome
                    ? "bg-income-soft text-income"
                    : "bg-brand-soft text-brand-strong"
                }`}
              >
                {isIncome ? "Pemasukan" : "Pengeluaran"}
              </span>
            </div>

            <div className="rounded-xl bg-app-bg px-4 py-3 text-center">
              <p className="text-xs text-muted">Nominal</p>
              <p
                className={`mt-0.5 text-2xl font-bold tabular-nums ${
                  isIncome ? "text-income" : "text-brand-strong"
                }`}
              >
                {isIncome ? "+" : "-"}
                {formatRupiah(transaction.amount)}
              </p>
            </div>

            <dl className="divide-y divide-line-soft rounded-xl border border-line-soft bg-surface">
              <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-sm">
                <dt className="shrink-0 text-muted">Tipe</dt>
                <dd className="text-right font-medium text-ink">
                  {isIncome ? "Pemasukan" : "Pengeluaran"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-sm">
                <dt className="shrink-0 text-muted">Tanggal</dt>
                <dd className="text-right font-medium text-ink">
                  {formatDateLabel(transaction.date)}
                </dd>
              </div>
              <div className="px-3.5 py-2.5 text-sm">
                <dt className="text-muted">Catatan</dt>
                <dd
                  className={`mt-1 break-words whitespace-pre-wrap ${
                    transaction.note ? "font-medium text-ink" : "italic text-muted/80"
                  }`}
                >
                  {transaction.note || "Tidak ada catatan"}
                </dd>
              </div>
            </dl>

            <div className="flex items-center gap-2.5 pt-1">
              <form action={deleteTransactionAction} onSubmit={confirmDelete} className="flex-1">
                <input type="hidden" name="id" value={transaction.id} />
                <input type="hidden" name="month" value={month} />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-expense/30 bg-surface px-3 py-2.5 text-sm font-medium text-expense transition-colors duration-150 hover:bg-expense-soft"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Hapus
                </button>
              </form>

              <button
                type="button"
                autoFocus
                onClick={() => onModeChange("edit")}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-strong"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Edit
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="pr-8">
              <h1 id={titleId} className="text-base font-semibold text-ink">
                Edit Transaksi
              </h1>
            </div>

            <TransactionEditForm
              key={transactionKey}
              transaction={transaction}
              categories={categories}
              month={month}
              onCancel={() => onModeChange("detail")}
              onSaved={() => dialogRef.current?.close()}
            />
          </div>
        )}
      </div>
    </dialog>
  );
}
