import type { ExecuteValues } from "mysql2/promise";
import { io } from "next/cache";
import { connection } from "next/server";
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

async function queryRows<T>(sql: string, params: ExecuteValues[] = []): Promise<T> {
  await connection();
  const [rows] = await db.execute(sql, params);
  return rows as T;
}

export async function getCategories(type?: TransactionType): Promise<Category[]> {
  const user = await requireUser();
  const sql = `SELECT id, name, type, icon_name, color_hex, is_custom
    FROM categories
    WHERE user_id = ?${type ? " AND type = ?" : ""}
    ORDER BY FIELD(type, 'EXPENSE', 'INCOME'), id`;
  const params: ExecuteValues[] = type ? [user.id, type] : [user.id];
  const rows = await queryRows<CategoryRow[]>(sql, params);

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

export async function getTransactions(month: string): Promise<Transaction[]> {
  const user = await requireUser();
  const { start, end } = getMonthRange(month);
  const rows = await queryRows<TransactionRow[]>(
    `SELECT t.id, t.category_id, t.type, t.amount, t.note, t.transaction_date,
            c.name AS category_name, c.icon_name, c.color_hex
     FROM transactions t
     INNER JOIN categories c ON c.id = t.category_id AND c.user_id = t.user_id
     WHERE t.user_id = ? AND t.transaction_date >= ? AND t.transaction_date < ?
     ORDER BY t.transaction_date DESC, t.id DESC`,
    [user.id, start, end],
  );

  return rows.map(mapTransactionRow);
}

export async function getTransaction(id: number): Promise<Transaction | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const user = await requireUser();

  const rows = await queryRows<TransactionRow[]>(
    `SELECT t.id, t.category_id, t.type, t.amount, t.note, t.transaction_date,
            c.name AS category_name, c.icon_name, c.color_hex
     FROM transactions t
     INNER JOIN categories c ON c.id = t.category_id AND c.user_id = t.user_id
     WHERE t.id = ? AND t.user_id = ?
     LIMIT 1`,
    [id, user.id],
  );

  return rows[0] ? mapTransactionRow(rows[0]) : null;
}

export async function getTodayInJakarta(): Promise<string> {
  // Next.js 16: tandakan pembacaan waktu sebagai request-time agar tidak
  // memicu error prerender "unstable value new Date()".
  await io();
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function getAllTimeTotals(): Promise<AllTimeTotals> {
  const user = await requireUser();
  const rows = await queryRows<TotalsRow[]>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS expense
     FROM transactions
     WHERE user_id = ?`,
    [user.id],
  );
  const row = rows[0] ?? { income: 0, expense: 0 };
  const income = Number(row.income ?? 0);
  const expense = Number(row.expense ?? 0);
  return { income, expense, balance: income - expense };
}

export async function getMonthSummary(month: string): Promise<MonthlySummary> {
  const user = await requireUser();
  const { start, end } = getMonthRange(month);
  const rows = await queryRows<TotalsRow[]>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS expense
     FROM transactions
     WHERE user_id = ? AND transaction_date >= ? AND transaction_date < ?`,
    [user.id, start, end],
  );
  const row = rows[0] ?? { income: 0, expense: 0 };
  const income = Number(row.income ?? 0);
  const expense = Number(row.expense ?? 0);
  return { month, income, expense, balance: income - expense };
}

export async function getMonthlySummary(): Promise<MonthlySummary[]> {
  const user = await requireUser();
  const rows = await queryRows<MonthlyRow[]>(
    `SELECT
       DATE_FORMAT(transaction_date, '%Y-%m') AS month,
       COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS expense
     FROM transactions
     WHERE user_id = ?
     GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
     ORDER BY month DESC`,
    [user.id],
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

export async function getProfileData(): Promise<ProfileData> {
  const user = await requireUser();
  const [rows, totals, monthly] = await Promise.all([
    queryRows<ProfileRow[]>(
      `SELECT
         (SELECT created_at FROM users WHERE id = ?) AS created_at,
         (SELECT COUNT(*) FROM transactions WHERE user_id = ?) AS transaction_count,
         (SELECT COUNT(*) FROM categories WHERE user_id = ?) AS category_count`,
      [user.id, user.id, user.id],
    ),
    getAllTimeTotals(),
    getMonthlySummary(),
  ]);

  const row = rows[0];
  return {
    name: user.name,
    email: user.email,
    createdAt: String(row?.created_at ?? ""),
    transactionCount: Number(row?.transaction_count ?? 0),
    categoryCount: Number(row?.category_count ?? 0),
    totals,
    monthly: monthly.slice(0, 6),
  };
}
