"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { fail, type ActionState } from "@/lib/action-state";
import type { TransactionType } from "@/lib/ecash";
import { parseMonth } from "@/lib/month";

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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00`))) {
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
  if (type !== "EXPENSE") {
    return fail("Kategori kustom hanya tersedia untuk pengeluaran.");
  }

  const iconName = String(formData.get("iconName") ?? "Package").trim().slice(0, 50);
  const colorInput = String(formData.get("colorHex") ?? "");
  const colorHex = /^#[0-9a-fA-F]{6}$/.test(colorInput) ? colorInput : "#38BDF8";

  try {
    await db.execute(
      `INSERT INTO categories (name, type, icon_name, color_hex, is_custom)
       VALUES (?, ?, ?, ?, TRUE)`,
      [name, type, iconName || "Package", colorHex],
    );
  } catch {
    return fail("Kategori gagal ditambahkan. Periksa koneksi database lalu coba lagi.");
  }

  revalidateCashPaths();
  return { status: "success", message: `Kategori ${name} ditambahkan.` };
}
