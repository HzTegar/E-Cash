"use client";

import Link from "next/link";
import { useEffect, useId, useRef, type FormEvent } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { deleteTransactionAction } from "@/app/actions";
import type { Transaction } from "@/lib/ecash";
import { formatDateLabel, formatRupiah } from "@/lib/format";
import CategoryIcon from "./category-icon";

function confirmDelete(event: FormEvent<HTMLFormElement>) {
  if (!window.confirm("Hapus transaksi ini?")) event.preventDefault();
}

export default function TransactionDetailDialog({
  open,
  transaction,
  month,
  editHref,
  onClose,
}: {
  open: boolean;
  transaction: Transaction;
  month: string;
  editHref: string;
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

    // Pastikan modal tidak tertinggal di top layer saat halaman diganti
    // (misal setelah mengetuk Edit), karena itu membuat halaman tujuan inert.
    return () => {
      if (dialog.open) dialog.close();
    };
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

            <Link
              href={editHref}
              prefetch={true}
              autoFocus
              onClick={handleCloseClick}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-strong"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit
            </Link>
          </div>
        </div>
      </div>
    </dialog>
  );
}
