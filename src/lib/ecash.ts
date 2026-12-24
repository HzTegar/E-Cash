import { cacheLife, cacheTag, io } from "next/cache";
import type { ExecuteValues } from "mysql2/promise";
import { db } from "./db";
import { requireUser } from "./auth";
import { getMonthRange } from "./month";

export type TransactionType = "INCOME" | "EXPENSE";

export type Category = {
  id: number;
  name: string;
  type: TransactionType;
  iconName: string;
  colorHex: string;
  isCustom: boolean;
};

export type Transaction = {
  id: number;
  categoryId: number;
  categoryName: string;
  iconName: string;
  colorHex: string;
  type: TransactionType;
  amount: number;
  note: string | null;
  date: string;
};

export type AllTimeTotals = {
  income: number;
  expense: number;
  balance: number;
};

export type MonthlySummary = {
  month: string; // YYYY-MM
  income: number;
  expense: number;
  balance: number; // income - expense for that month
};

export type ProfileData = {
  name: string;
  email: string;
  createdAt: string;
  transactionCount: number;
  categoryCount: number;
  totals: AllTimeTotals;
  monthly: MonthlySummary[];
};

type ProfileRow = {
  name: string;
  email: string;
  created_at: string;
  transaction_count: string | number;
  category_count: string | number;
};

type CategoryRow = {
  id: number;
  name: string;
  type: TransactionType;
  icon_name: string;
  color_hex: string;
  is_custom: number | boolean;
};

type TransactionRow = {
  id: number;
  category_id: number;
  type: TransactionType;
  amount: string | number;
  note: string | null;
  transaction_date: string;
  category_name: string;
  icon_name: string;
  color_hex: string;
};

type TotalsRow = {
  income: string | number | null;
  expense: string | number | null;
};

type MonthlyRow = {
  month: string;
  income: string | number | null;
  expense: string | number | null;
};

// stale >= 5 menit agar hasil masuk ke App Shell dan ikut di-prefetch,
// revalidate/expire > 0 agar tidak menjadi "dynamic hole" saat prerender.
const DATA_CACHE_LIFE = { stale: 300, revalidate: 300, expire: 3600 } as const;

function userCacheTag(userId: number): string {
  return `ecash:u:${userId}`;
}

// Dipakai di dalam scope "use cache": connection()/cookies() dilarang di sana,
// jadi runtime dynamic ditandakan lebih dulu oleh requireUser() di pemanggil.
async function readRows<T>(sql: string, params: ExecuteValues[] = []): Promise<T> {
  const [rows] = await db.execute(sql, params);
  return rows as T;
}

async function loadCategories(
  userId: number,
  type: TransactionType | null,
): Promise<Category[]> {
  "use cache";
  cacheLife(DATA_CACHE_LIFE);
  cacheTag(userCacheTag(userId));

  const rows = await readRows<CategoryRow[]>(
    `SELECT id, name, type, icon_name, color_hex, is_custom
     FROM categories
     WHERE user_id = ?${type ? " AND type = ?" : ""}
     ORDER BY FIELD(type, 'EXPENSE', 'INCOME'), id`,
    type ? [userId, type] : [userId],
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    iconName: row.icon_name,
    colorHex: row.color_hex.toUpperCase(),
    isCustom: Boolean(row.is_custom),
  }));
}

function mapTransactionRow(row: TransactionRow): Transaction {
  return {
    id: row.id,
    categoryId: row.category_id,
    categoryName: row.category_name,
    iconName: row.icon_name,
    colorHex: row.color_hex.toUpperCase(),
    type: row.type,
    amount: Number(row.amount),
    note: row.note,
    date: row.transaction_date,
  };
}

const TRANSACTION_SELECT = `SELECT t.id, t.category_id, t.type, t.amount, t.note, t.transaction_date,
       c.name AS category_name, c.icon_name, c.color_hex
FROM transactions t
INNER JOIN categories c ON c.id = t.category_id AND c.user_id = t.user_id`;

async function loadTransactions(userId: number, month: string): Promise<Transaction[]> {
  "use cache";
  cacheLife(DATA_CACHE_LIFE);
  cacheTag(userCacheTag(userId));

  const { start, end } = getMonthRange(month);
  const rows = await readRows<TransactionRow[]>(
    `${TRANSACTION_SELECT}
     WHERE t.user_id = ? AND t.transaction_date >= ? AND t.transaction_date < ?
     ORDER BY t.transaction_date DESC, t.id DESC`,
    [userId, start, end],
  );

  return rows.map(mapTransactionRow);
}

async function loadTransaction(userId: number, id: number): Promise<Transaction | null> {
  "use cache";
  cacheLife(DATA_CACHE_LIFE);
  cacheTag(userCacheTag(userId));

  const rows = await readRows<TransactionRow[]>(
    `${TRANSACTION_SELECT}
     WHERE t.id = ? AND t.user_id = ?
     LIMIT 1`,
    [id, userId],
  );

  return rows[0] ? mapTransactionRow(rows[0]) : null;
}

export async function getTodayInJakarta(): Promise<string> {
  "use cache";
  cacheLife(DATA_CACHE_LIFE);
  // Next.js 16: io() di dalam scope "use cache" menandai waktu baca tanpa
  // mengeluarkan hasil dari App Shell.
  await io();
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function loadAllTimeTotals(userId: number): Promise<AllTimeTotals> {
  "use cache";
  cacheLife(DATA_CACHE_LIFE);
  cacheTag(userCacheTag(userId));

  const rows = await readRows<TotalsRow[]>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS expense
     FROM transactions
     WHERE user_id = ?`,
    [userId],
  );
  const row = rows[0] ?? { income: 0, expense: 0 };
  const income = Number(row.income ?? 0);
  const expense = Number(row.expense ?? 0);
  return { income, expense, balance: income - expense };
}

async function loadMonthSummary(userId: number, month: string): Promise<MonthlySummary> {
  "use cache";
  cacheLife(DATA_CACHE_LIFE);
  cacheTag(userCacheTag(userId));

  const { start, end } = getMonthRange(month);
  const rows = await readRows<TotalsRow[]>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS expense
     FROM transactions
     WHERE user_id = ? AND transaction_date >= ? AND transaction_date < ?`,
    [userId, start, end],
  );
  const row = rows[0] ?? { income: 0, expense: 0 };
  const income = Number(row.income ?? 0);
  const expense = Number(row.expense ?? 0);
  return { month, income, expense, balance: income - expense };
}

async function loadMonthlySummary(userId: number): Promise<MonthlySummary[]> {
  "use cache";
  cacheLife(DATA_CACHE_LIFE);
  cacheTag(userCacheTag(userId));

  const rows = await readRows<MonthlyRow[]>(
    `SELECT
       DATE_FORMAT(transaction_date, '%Y-%m') AS month,
       COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS expense
     FROM transactions
     WHERE user_id = ?
     GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
     ORDER BY month DESC`,
    [userId],
  );

  return rows.map((row) => {
    const income = Number(row.income ?? 0);
    const expense = Number(row.expense ?? 0);
    return {
      month: row.month,
      income,
      expense,
      balance: income - expense,
    };
  });
}

async function loadProfileData(userId: number): Promise<ProfileData> {
  "use cache";
  cacheLife(DATA_CACHE_LIFE);
  cacheTag(userCacheTag(userId));

  const [rows, totals, monthly] = await Promise.all([
    readRows<ProfileRow[]>(
      `SELECT u.name, u.email, u.created_at,
              (SELECT COUNT(*) FROM transactions WHERE user_id = ?) AS transaction_count,
              (SELECT COUNT(*) FROM categories WHERE user_id = ?) AS category_count
       FROM users u
       WHERE u.id = ?`,
      [userId, userId, userId],
    ),
    loadAllTimeTotals(userId),
    loadMonthlySummary(userId),
  ]);

  const row = rows[0];
  return {
    name: row?.name ?? "",
    email: row?.email ?? "",
    createdAt: String(row?.created_at ?? ""),
    transactionCount: Number(row?.transaction_count ?? 0),
    categoryCount: Number(row?.category_count ?? 0),
    totals,
    monthly: monthly.slice(0, 6),
  };
}

// Public wrappers: selalu cek sesi di request-time, lalu baca data dari cache
// yang di-key per user_id dan dibersihkan lewat updateTag saat ada perubahan.
export async function getCategories(type?: TransactionType): Promise<Category[]> {
  const user = await requireUser();
  return loadCategories(user.id, type ?? null);
}

export async function getTransactions(month: string): Promise<Transaction[]> {
  const user = await requireUser();
  return loadTransactions(user.id, month);
}

export async function getTransaction(id: number): Promise<Transaction | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const user = await requireUser();
  return loadTransaction(user.id, id);
}

export async function getAllTimeTotals(): Promise<AllTimeTotals> {
  const user = await requireUser();
  return loadAllTimeTotals(user.id);
}

export async function getMonthSummary(month: string): Promise<MonthlySummary> {
  const user = await requireUser();
  return loadMonthSummary(user.id, month);
}

export async function getMonthlySummary(): Promise<MonthlySummary[]> {
  const user = await requireUser();
  return loadMonthlySummary(user.id);
}

export async function getProfileData(): Promise<ProfileData> {
  const user = await requireUser();
  return loadProfileData(user.id);
}
