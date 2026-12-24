import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "./db";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
};

type UserRow = {
  id: number;
  name: string;
  email: string;
  password_hash: string;
};

type SessionRow = {
  id: number;
  name: string;
  email: string;
  expires_at: string | Date;
};

const SESSION_COOKIE = "ecash_session";
const SESSION_DAYS = 30;

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (typeof stored !== "string" || !stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expected] = parts;
  if (!salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expected, "hex");
  if (actual.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actual, expectedBuf);
}

export function createPasswordHash(password: string): string {
  return hashPassword(password);
}

function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function sessionExpiry(): Date {
  const d = new Date();
  d.setDate(d.getDate() + SESSION_DAYS);
  return d;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 190;
}

export function isValidName(name: string): boolean {
  const n = name.trim();
  return n.length >= 2 && n.length <= 100;
}

export function isValidPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 72;
}

async function setSessionCookie(token: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
}

export async function createSession(userId: number): Promise<void> {
  await connection();
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(token);
  const expiresAt = sessionExpiry();
  await db.execute(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)",
    [tokenHash, userId, expiresAt],
  );
  await setSessionCookie(token, expiresAt);
}

export async function deleteCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await connection();
    const tokenHash = hashSessionToken(token);
    await db.execute("DELETE FROM sessions WHERE id = ?", [tokenHash]).catch(() => {});
  }
  await clearSessionCookie();
}

// Deduplikasi lookup session dalam satu request (mis. /profile memanggil
// requireUser berkali-kali lewat helper data) tanpa meng-cache lintas request.
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  // cookies() sudah menandakan request-time; connection() tidak diperlukan di
  // sini agar lookup sesi boleh masuk ke App Shell yang spesifik per sesi.
  const tokenHash = hashSessionToken(token);
  const [rows] = await db.execute(
    `SELECT u.id, u.name, u.email, s.expires_at
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.id = ?
     LIMIT 1`,
    [tokenHash],
  );
  const sessions = rows as SessionRow[];
  const session = sessions[0];
  if (!session) return null;

  const expiresAt = new Date(session.expires_at);
  if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
    await db.execute("DELETE FROM sessions WHERE id = ?", [tokenHash]).catch(() => {});
    await clearSessionCookie();
    return null;
  }

  return { id: session.id, name: session.name, email: session.email };
});

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function getUserByEmail(email: string): Promise<UserRow | null> {
  await connection();
  const [rows] = await db.execute(
    "SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1",
    [email],
  );
  const users = rows as UserRow[];
  return users[0] ?? null;
}

export async function createUser(name: string, email: string, password: string): Promise<number> {
  await connection();
  const passwordHash = createPasswordHash(password);
  const [result] = await db.execute(
    "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
    [name.trim(), email, passwordHash],
  );
  const insertResult = result as { insertId: number };
  return Number(insertResult.insertId);
}

export async function verifyUserPassword(userId: number, password: string): Promise<boolean> {
  await connection();
  const [rows] = await db.execute(
    "SELECT password_hash FROM users WHERE id = ? LIMIT 1",
    [userId],
  );
  const users = rows as Array<{ password_hash: string }>;
  return users[0] ? verifyPassword(password, users[0].password_hash) : false;
}

export async function updateUserPassword(userId: number, newPassword: string): Promise<void> {
  await connection();
  const passwordHash = createPasswordHash(newPassword);
  await db.execute("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, userId]);

  // Keep the current device signed in; invalidate other sessions.
  const cookieStore = await cookies();
  const currentToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (currentToken) {
    const currentHash = hashSessionToken(currentToken);
    await db.execute("DELETE FROM sessions WHERE user_id = ? AND id <> ?", [userId, currentHash]);
  } else {
    await db.execute("DELETE FROM sessions WHERE user_id = ?", [userId]);
  }
}

export async function seedDefaultCategoriesForUser(userId: number): Promise<void> {
  await connection();
  const [rows] = await db.execute(
    "SELECT id FROM categories WHERE user_id = ? LIMIT 1",
    [userId],
  );
  if ((rows as Array<{ id: number }>).length > 0) return;

  const defaults: Array<[string, "INCOME" | "EXPENSE", string, string]> = [
    ["Gaji", "INCOME", "Briefcase", "#10B981"],
    ["Investasi", "INCOME", "TrendingUp", "#059669"],
    ["Uang Bulanan", "INCOME", "Wallet", "#38BDF8"],
    ["Uang Jajan", "INCOME", "Coins", "#0EA5E9"],
    ["Paruh Waktu", "INCOME", "Clock", "#0284C7"],
    ["Bonus", "INCOME", "Award", "#34D399"],
    ["Belanja", "EXPENSE", "ShoppingBag", "#38BDF8"],
    ["Makanan", "EXPENSE", "Utensils", "#F97316"],
    ["Minuman", "EXPENSE", "CupSoda", "#06B6D4"],
    ["Transportasi", "EXPENSE", "Bus", "#6366F1"],
    ["Kendaraan", "EXPENSE", "Car", "#0EA5E9"],
    ["Mobil / Motor", "EXPENSE", "Bike", "#8B5CF6"],
    ["Bepergian", "EXPENSE", "Plane", "#EC4899"],
    ["Kesehatan", "EXPENSE", "HeartPulse", "#EF4444"],
    ["Peliharaan", "EXPENSE", "PawPrint", "#F59E0B"],
    ["Perbaikan", "EXPENSE", "Wrench", "#64748B"],
    ["Makanan Ringan", "EXPENSE", "Cookie", "#EAB308"],
    ["Hadiah", "EXPENSE", "Gift", "#D946EF"],
    ["Lain-lain", "EXPENSE", "Package", "#94A3B8"],
  ];

  const values = defaults.map(() => "(?, ?, ?, ?, ?, FALSE)").join(", ");
  const params = defaults.flatMap(([name, type, iconName, colorHex]) => [
    userId,
    name,
    type,
    iconName,
    colorHex,
  ]);
  await db.execute(
    `INSERT INTO categories (user_id, name, type, icon_name, color_hex, is_custom)
     VALUES ${values}`,
    params,
  );
}
