import type { Transaction } from "./ecash";

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(value: number): string {
  return rupiahFormatter.format(value);
}

const numberFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

export function formatAmount(value: number): string {
  return numberFormatter.format(value);
}

export function formatGroupDateParts(date: string): { shortDate: string; weekday: string } {
  const parsed = new Date(`${date}T00:00:00`);
  const shortDate = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  })
    .format(parsed)
    .replace(/\./g, "");
  const weekday = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
  }).format(parsed);
  return { shortDate, weekday };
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

const FALLBACK_COLORS = [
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
  "#B91C1C",
  "#1D4ED8",
  "#047857",
  "#A16207",
];

function hslToHex(h: number, s: number, l: number): string {
  const s1 = s / 100;
  const l1 = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s1 * Math.min(l1, 1 - l1);
  const f = (n: number) => l1 - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0").toUpperCase();
  return "#" + toHex(f(0)) + toHex(f(8)) + toHex(f(4));
}

function ensureDistinctColors(items: BreakdownItem[]): BreakdownItem[] {
  const used = new Set<string>();
  return items.map((item) => {
    const original = item.colorHex.toUpperCase();
    if (!used.has(original)) {
      used.add(original);
      return original === item.colorHex ? item : { ...item, colorHex: original };
    }
    // find a replacement
    let replacement: string | null = null;
    for (const c of FALLBACK_COLORS) {
      const cu = c.toUpperCase();
      if (!used.has(cu)) {
        replacement = cu;
        break;
      }
    }
    if (!replacement) {
      for (let i = 0; i < 360; i += 23) {
        const hex = hslToHex(i, 65, 45);
        if (!used.has(hex)) {
          replacement = hex;
          break;
        }
      }
    }
    const colorHex = replacement ?? original;
    used.add(colorHex);
    return { ...item, colorHex };
  });
}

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

  const items = [...byCategory.values()]
    .map((item) => ({ ...item, percent: (item.amount / total) * 100 }))
    .sort((a, b) => b.amount - a.amount);

  return ensureDistinctColors(items);
}

export function getExpenseBreakdown(transactions: Transaction[]): BreakdownItem[] {
  return getBreakdown(transactions, "EXPENSE");
}

export function getIncomeBreakdown(transactions: Transaction[]): BreakdownItem[] {
  return getBreakdown(transactions, "INCOME");
}
