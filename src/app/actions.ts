"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { fail, type ActionState } from "@/lib/action-state";
import {
  createSession,
  createUser,
  deleteCurrentSession,
  getUserByEmail,
  isValidEmail,
  isValidName,
  isValidPassword,
  normalizeEmail,
  requireUser,
  seedDefaultCategoriesForUser,
  updateUserPassword,
  verifyPassword,
  verifyUserPassword,
} from "@/lib/auth";
import type { TransactionType } from "@/lib/ecash";
import { parseMonth } from "@/lib/month-server";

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

async function pickDistinctColor(
  userId: number,
  type: TransactionType,
  preferred: string | null,
): Promise<string> {
  const [rows] = await db.query(
    "SELECT color_hex FROM categories WHERE user_id = ? AND type = ?",
    [userId, type],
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
  userId: number,
  categoryId: number,
  type: TransactionType,
): Promise<boolean> {
  const [rows] = await db.query(
    "SELECT id, type FROM categories WHERE id = ? AND user_id = ? LIMIT 1",
    [categoryId, userId],
  );
  const categories = rows as Array<{ id: number; type: TransactionType }>;
  return categories.length > 0 && categories[0].type === type;
}

// Hanya data milik user yang berubah diinvalidasi; updateTag juga langsung
// membersihkan cache prefetch di browser supaya read-your-own-writes tetap akurat.
function invalidateUserData(userId: number) {
  updateTag(`ecash:u:${userId}`);
}

export async function registerAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (!isValidName(name)) return fail("Nama minimal 2 karakter.");
  if (!isValidEmail(email)) return fail("Masukkan email yang valid.");
  if (!isValidPassword(password)) return fail("Password minimal 8 karakter.");
  if (password !== confirm) return fail("Konfirmasi password tidak sama.");

  try {
    const existing = await getUserByEmail(email);
    if (existing) return fail("Email ini sudah terdaftar. Silakan masuk.");

    const userId = await createUser(name, email, password);
    await seedDefaultCategoriesForUser(userId);
    await createSession(userId);
  } catch (error) {
    console.error("[registerAction]", error instanceof Error ? error.message : "unknown error");
    return fail("Pendaftaran gagal. Coba lagi.");
  }

  redirect("/riwayat");
}

export async function loginAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");

  if (!isValidEmail(email) || !password) {
    return fail("Email atau password salah.");
  }

  try {
    const user = await getUserByEmail(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      // Generic message to avoid account enumeration.
      return fail("Email atau password salah.");
    }
    await createSession(user.id);
  } catch (error) {
    console.error("[loginAction]", error instanceof Error ? error.message : "unknown error");
    if (process.env.NODE_ENV !== "production") {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code?: unknown }).code ?? "")
          : "";
      if (code === "ER_ACCESS_DENIED_ERROR") {
        return fail("Gagal masuk: kredensial database di .env.local ditolak MySQL.");
      }
      if (code === "ECONNREFUSED" || code === "ETIMEDOUT") {
        return fail("Gagal masuk: tidak dapat terhubung ke server MySQL.");
      }
      if (code === "ER_BAD_DB_ERROR" || code === "ER_NO_SUCH_TABLE") {
        return fail("Gagal masuk: database atau tabel (users/sessions) belum dibuat.");
      }
    }
    return fail("Gagal masuk. Coba lagi.");
  }

  redirect("/riwayat");
}

export async function logoutAction(): Promise<void> {
  await deleteCurrentSession();
  redirect("/login");
}

export async function changePasswordAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword) return fail("Masukkan password saat ini.");
  if (!isValidPassword(newPassword)) return fail("Password baru minimal 8 karakter.");
  if (newPassword !== confirmPassword) return fail("Konfirmasi password baru tidak sama.");
  if (newPassword === currentPassword) return fail("Password baru harus berbeda dari password saat ini.");

  try {
    if (!(await verifyUserPassword(user.id, currentPassword))) {
      return fail("Password saat ini salah.");
    }
    await updateUserPassword(user.id, newPassword);
  } catch (error) {
    console.error("[changePasswordAction]", error instanceof Error ? error.message : "unknown error");
    return fail("Gagal memperbarui password. Coba lagi.");
  }

  return { status: "success", message: "Password berhasil diperbarui." };
}

export async function createTransactionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = parseTransaction(formData);
  if (!parsed.ok) return fail(parsed.message);

  const { type, categoryId, amount, date, note } = parsed.value;

  try {
    const [result] = await db.query(
      `INSERT INTO transactions (user_id, category_id, type, amount, note, transaction_date)
       SELECT ?, id, type, ?, ?, ?
       FROM categories
       WHERE id = ? AND user_id = ? AND type = ?
       LIMIT 1`,
      [user.id, amount, note || null, date, categoryId, user.id, type],
    );
    const { affectedRows } = result as { affectedRows?: number };
    if (!affectedRows) {
      return fail("Kategori tidak ditemukan atau tidak cocok dengan tipe transaksi.");
    }
  } catch {
    return fail("Transaksi gagal disimpan. Periksa koneksi database lalu coba lagi.");
  }

  invalidateUserData(user.id);
  redirect(`/riwayat?month=${await parseMonth(date)}&saved=1`);
}

export async function updateTransactionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return fail("Transaksi tidak valid.");

  const parsed = parseTransaction(formData);
  if (!parsed.ok) return fail(parsed.message);

  const { type, categoryId, amount, date, note } = parsed.value;

  try {
    const [[existing], categoryOk] = await Promise.all([
      db.query(
        "SELECT id FROM transactions WHERE id = ? AND user_id = ? LIMIT 1",
        [id, user.id],
      ),
      categoryMatchesType(user.id, categoryId, type),
    ]);
    if ((existing as Array<{ id: number }>).length === 0) {
      return fail("Transaksi tidak ditemukan. Muat ulang halaman lalu coba lagi.");
    }

    if (!categoryOk) {
      return fail("Kategori tidak ditemukan atau tidak cocok dengan tipe transaksi.");
    }

    await db.query(
      `UPDATE transactions
       SET category_id = ?, type = ?, amount = ?, note = ?, transaction_date = ?
       WHERE id = ? AND user_id = ?`,
      [categoryId, type, amount, note || null, date, id, user.id],
    );
  } catch {
    return fail("Transaksi gagal diperbarui. Periksa koneksi database lalu coba lagi.");
  }

  invalidateUserData(user.id);
  redirect(`/riwayat?month=${await parseMonth(date)}&updated=1`);
}

export async function deleteTransactionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const month = await parseMonth(String(formData.get("month") ?? ""));
  if (!Number.isInteger(id) || id <= 0) return;

  try {
    await db.query("DELETE FROM transactions WHERE id = ? AND user_id = ?", [id, user.id]);
  } catch {
    redirect(`/riwayat?month=${month}&delete_error=1`);
  }

  invalidateUserData(user.id);
  redirect(`/riwayat?month=${month}&deleted=1`);
}

export async function createCategoryAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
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
    colorHex = await pickDistinctColor(user.id, type, preferred);
    await db.query(
      `INSERT INTO categories (user_id, name, type, icon_name, color_hex, is_custom)
       VALUES (?, ?, ?, ?, ?, TRUE)`,
      [user.id, name, type, iconName || "Package", colorHex],
    );
  } catch {
    return fail("Kategori gagal ditambahkan. Periksa koneksi database lalu coba lagi.");
  }

  invalidateUserData(user.id);
  if (returnTo) {
    redirect(returnTo);
  }
  return { status: "success", message: `Kategori ${name} ditambahkan.` };
}

