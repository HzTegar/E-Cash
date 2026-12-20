"use client";

import { useState, type FormEvent } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { deleteTransactionAction } from "@/app/actions";
import type { Category, Transaction } from "@/lib/ecash";
import { formatAmount, formatRupiah, formatShortDate } from "@/lib/format";
import CategoryIcon from "./category-icon";
import TransactionDetailDialog, { type DialogMode } from "./transaction-detail-dialog";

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
  const [mode, setMode] = useState<DialogMode>("detail");

  const isIncome = transaction.type === "INCOME";

  function openDialog(nextMode: DialogMode) {
    setMode(nextMode);
    setOpen(true);
  }

  function confirmDelete(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("Hapus transaksi ini?")) event.preventDefault();
  }

  return (
    <div>
      <article className="flex items-center gap-3 bg-surface px-4 py-3 transition-colors duration-150 hover:bg-app-bg/60 md:rounded-xl md:border md:border-line md:p-3">
        <button
          type="button"
          onClick={() => openDialog("detail")}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full md:h-11 md:w-11 md:rounded-xl"
            style={{
              backgroundColor: `${transaction.colorHex}1A`,
              color: transaction.colorHex,
            }}
          >
            <CategoryIcon name={transaction.iconName} className="h-5 w-5 md:h-[22px] md:w-[22px]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink md:hidden">
              {transaction.note || transaction.categoryName}
            </p>
            <p className="hidden truncate text-sm font-medium text-ink md:block">
              {transaction.categoryName}
            </p>
            <p className="hidden truncate text-xs text-muted md:block">
              {formatShortDate(transaction.date)} ·{" "}
              {transaction.note || (isIncome ? "Pemasukan" : "Pengeluaran")}
            </p>
          </div>
          <p
            className={`shrink-0 text-sm font-medium tabular-nums md:font-semibold ${
              isIncome ? "text-income" : "text-expense"
            }`}
          >
            <span className="md:hidden">
              {isIncome ? "+" : "-"}
              {formatAmount(transaction.amount)}
            </span>
            <span className="hidden md:inline">
              {isIncome ? "+" : "-"}
              {formatRupiah(transaction.amount)}
            </span>
          </p>
        </button>

        <div className="hidden shrink-0 items-center gap-1 md:flex">
          <button
            type="button"
            aria-label="Ubah transaksi"
            aria-haspopup="dialog"
            onClick={() => openDialog("edit")}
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

      <TransactionDetailDialog
        open={open}
        mode={mode}
        onModeChange={setMode}
        transaction={transaction}
        categories={categories}
        month={month}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}
