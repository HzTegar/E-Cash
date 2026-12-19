import type { Transaction } from "./ecash";

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(value: number): string {
  return rupiahFormatter.format(value);
}

export function formatDateLabel(date: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

export function formatShortDate(date: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
  }).format(new Date(`${date}T00:00:00`));
}

export function getTotals(transactions: Transaction[]) {
  let income = 0;
  let expense = 0;

  for (const transaction of transactions) {
    if (transaction.type === "INCOME") income += transaction.amount;
    else expense += transaction.amount;
  }

  return { income, expense, net: income - expense };
}

export type BreakdownItem = {
  categoryId: number;
  categoryName: string;
  iconName: string;
  colorHex: string;
  amount: number;
  percent: number;
};

function getBreakdown(
  transactions: Transaction[],
  type: Transaction["type"],
): BreakdownItem[] {
  const total = transactions.reduce(
    (sum, item) => sum + (item.type === type ? item.amount : 0),
    0,
  );

  if (total === 0) return [];

  const byCategory = new Map<number, BreakdownItem>();

  for (const transaction of transactions) {
    if (transaction.type !== type) continue;

    const current = byCategory.get(transaction.categoryId);
    if (current) {
      current.amount += transaction.amount;
      continue;
    }

    byCategory.set(transaction.categoryId, {
      categoryId: transaction.categoryId,
      categoryName: transaction.categoryName,
      iconName: transaction.iconName,
      colorHex: transaction.colorHex,
      amount: transaction.amount,
      percent: 0,
    });
  }

  return [...byCategory.values()]
    .map((item) => ({ ...item, percent: (item.amount / total) * 100 }))
    .sort((a, b) => b.amount - a.amount);
}

export function getExpenseBreakdown(transactions: Transaction[]): BreakdownItem[] {
  return getBreakdown(transactions, "EXPENSE");
}

export function getIncomeBreakdown(transactions: Transaction[]): BreakdownItem[] {
  return getBreakdown(transactions, "INCOME");
}
