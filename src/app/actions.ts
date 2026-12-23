"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { fail, type ActionState } from "@/lib/action-state";
import type { TransactionType } from "@/lib/ecash";
import { parseMonth } from "@/lib/month";

// Distinct palette. Used to auto-pick a color not already used by another category of the same type.
const CATEGORY_PALETTE = [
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

function normalizeHex(value: string): string | null {
  const v = value.trim().toUpperCase();
  return /^#[0-9A-F]{6}$/.test(v) ? v : null;
}

async function pickDistinctColor(type: TransactionType, preferred: string | null): Promise<string> {
  const [rows] = await db.execute(
    "SELECT color_hex FROM categories WHERE type = ?",
    [type],
  );
  const used = new Set(
    (rows as Array<{ color_hex: string }>).map((r) => r.color_hex.toUpperCase()),
  );

  if (preferred && !used.has(preferred)) return preferred;

  for (const color of CATEGORY_PALETTE) {
    if (!used.has(color)) return color;
  }

  for (let i = 0; i < 360; i += 23) {
    const hex = hslToHex(i, 65, 45);
    if (!used.has(hex)) return hex;
  }
  return preferred ?? CATEGORY_PALETTE[0];
}

function hslToHex(h: number, s: number, l: number): string {
  const s1 = s / 100;
  const l1 = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s1 * Math.min(l1, 1 - l1);
  const f = (n: number) => l1 - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0").toUpperCase();
  return "#" + toHex(f(0)) + toHex(f(8)) + toHex(f(4));
}

type TransactionInput = {
  type: TransactionType;
  categoryId: number;
  amount: number;
  date: string;
  note: string;
};

function parseType(value: FormDataEntryValue | null): TransactionType | null {
  const type = String(value ?? "");
  return type === "INCOME" || type === "EXPENSE" ? type : null;
}

function parseTransaction(
  formData: FormData,
): { ok: true; value: TransactionInput } | { ok: false; message: string } {
  const type = parseType(formData.get("type"));
  if (!type) return { ok: false, message: "Pilih tipe transaksi terlebih dahulu." };

  const categoryId = Number(formData.get("categoryId"));
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return { ok: false, message: "Pilih kategori yang valid." };
  }

  const amount = Number(String(formData.get("amount") ?? "").replace(/\D/g, ""));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 99_999_999_999_999) {
    return { ok: false, message: "Masukkan nominal Rupiah yang lebih besar dari 0." };
  }

  const date = String(formData.get("date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + "T00:00:00"))) {
    return { ok: false, message: "Masukkan tanggal transaksi yang valid." };
  }

  return {
    ok: true,
    value: {
      type,
      categoryId,
      amount,
      date,
      note: String(formData.get("note") ?? "").trim().slice(0, 255),
    },
  };
}

async function categoryMatchesType(
  categoryId: number,
  type: TransactionType,
): Promise<boolean> {
  const [rows] = await db.execute(
    "SELECT id, type FROM categories WHERE id = ? LIMIT 1",
    [categoryId],
  );
  const categories = rows as Array<{ id: number; type: TransactionType }>;
  return categories.length > 0 && categories[0].type === type;
}

function revalidateCashPaths() {
  revalidatePath("/riwayat");
  revalidatePath("/grafik");
  revalidatePath("/tambah");
  revalidatePath("/laporan");
}

export async function createTransactionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseTransaction(formData);
  if (!parsed.ok) return fail(parsed.message);

  const { type, categoryId, amount, date, note } = parsed.value;

  try {
    if (!(await categoryMatchesType(categoryId, type))) {
      return fail("Kategori tidak ditemukan atau tidak cocok dengan tipe transaksi.");
    }

    await db.execute(
      `INSERT INTO transactions (category_id, type, amount, note, transaction_date)
       VALUES (?, ?, ?, ?, ?)`,
      [categoryId, type, amount, note || null, date],
    );
  } catch {
    return fail("Transaksi gagal disimpan. Periksa koneksi database lalu coba lagi.");
  }

  revalidateCashPaths();
  redirect(`/riwayat?month=${parseMonth(date)}&saved=1`);
}

export async function updateTransactionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return fail("Transaksi tidak valid.");

  const parsed = parseTransaction(formData);
  if (!parsed.ok) return fail(parsed.message);

  const { type, categoryId, amount, date, note } = parsed.value;

  try {
    const [existing] = await db.execute(
      "SELECT id FROM transactions WHERE id = ? LIMIT 1",
      [id],
    );
    if ((existing as Array<{ id: number }>).length === 0) {
      return fail("Transaksi tidak ditemukan. Muat ulang halaman lalu coba lagi.");
    }

    if (!(await categoryMatchesType(categoryId, type))) {
      return fail("Kategori tidak ditemukan atau tidak cocok dengan tipe transaksi.");
    }

    await db.execute(
      `UPDATE transactions
       SET category_id = ?, type = ?, amount = ?, note = ?, transaction_date = ?
       WHERE id = ?`,
      [categoryId, type, amount, note || null, date, id],
    );
  } catch {
    return fail("Transaksi gagal diperbarui. Periksa koneksi database lalu coba lagi.");
  }

  revalidateCashPaths();
  redirect(`/riwayat?month=${parseMonth(date)}&updated=1`);
}

export async function deleteTransactionAction(formData: FormData): Promise<void> {
  const id = Number(formData.get("id"));
  const month = parseMonth(String(formData.get("month") ?? ""));
  if (!Number.isInteger(id) || id <= 0) return;

  try {
    await db.execute("DELETE FROM transactions WHERE id = ?", [id]);
  } catch {
    redirect(`/riwayat?month=${month}&delete_error=1`);
  }

  revalidateCashPaths();
  redirect(`/riwayat?month=${month}&deleted=1`);
}

export async function createCategoryAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const name = String(formData.get("name") ?? "").trim().slice(0, 100);
  if (!name) return fail("Nama kategori tidak boleh kosong.");

  const type = parseType(formData.get("type"));
  if (!type) return fail("Pilih tipe kategori terlebih dahulu.");

  const iconName = String(formData.get("iconName") ?? "Package").trim().slice(0, 50);
  const preferred = normalizeHex(String(formData.get("colorHex") ?? ""));
  const returnToRaw = String(formData.get("returnTo") ?? "").trim();
  const returnTo =
    returnToRaw.startsWith("/tambah") && !returnToRaw.startsWith("//")
      ? returnToRaw
      : "";

  let colorHex: string;
  try {
    colorHex = await pickDistinctColor(type, preferred);
    await db.execute(
      `INSERT INTO categories (name, type, icon_name, color_hex, is_custom)
       VALUES (?, ?, ?, ?, TRUE)`,
      [name, type, iconName || "Package", colorHex],
    );
  } catch {
    return fail("Kategori gagal ditambahkan. Periksa koneksi database lalu coba lagi.");
  }

  revalidateCashPaths();
  if (returnTo) {
    redirect(returnTo);
  }
  return { status: "success", message: `Kategori ${name} ditambahkan.` };
}
