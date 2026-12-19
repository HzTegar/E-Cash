"use client";

import { useState } from "react";
import DonutChart from "./donut-chart";
import type { BreakdownItem } from "@/lib/format";

type View = "EXPENSE" | "INCOME";

type Props = {
  expenseTotal: number;
  expenseItems: BreakdownItem[];
  incomeTotal: number;
  incomeItems: BreakdownItem[];
};

const options: { value: View; label: string }[] = [
  { value: "EXPENSE", label: "Pengeluaran" },
  { value: "INCOME", label: "Pemasukan" },
];

export default function GrafikView({
  expenseTotal,
  expenseItems,
  incomeTotal,
  incomeItems,
}: Props) {
  const [view, setView] = useState<View>("EXPENSE");
  const isExpense = view === "EXPENSE";

  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        <div
          className="inline-flex rounded-lg border border-line bg-surface p-1"
          role="radiogroup"
          aria-label="Pilih jenis grafik"
        >
          {options.map((option) => {
            const active = view === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setView(option.value)}
                className={`min-w-[120px] rounded-md px-4 py-2 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? option.value === "INCOME"
                      ? "bg-income text-white"
                      : "bg-expense text-white"
                    : "text-muted hover:bg-app-bg hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <DonutChart
        total={isExpense ? expenseTotal : incomeTotal}
        items={isExpense ? expenseItems : incomeItems}
        label={isExpense ? "Pengeluaran" : "Pemasukan"}
        emptyLabel={
          isExpense
            ? "Belum ada pengeluaran tercatat di bulan ini."
            : "Belum ada pemasukan tercatat di bulan ini."
        }
      />
    </div>
  );
}
