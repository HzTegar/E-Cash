import { cacheLife, io } from "next/cache";
import { currentMonth as syncCurrentMonth } from "./month";

// Versi server untuk halaman & Server Actions: di-cache agar aman saat
// prerender sekaligus cukup segar (stale 5 menit) untuk masuk App Shell.
export async function currentMonth(): Promise<string> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  await io();
  return syncCurrentMonth();
}

export async function parseMonth(value?: string | string[]): Promise<string> {
  const raw = Array.isArray(value) ? value[0] : value;

  if (raw && /^\d{4}-\d{2}$/.test(raw)) {
    const [year, month] = raw.split("-").map(Number);
    if (month >= 1 && month <= 12) {
      return `${year}-${String(month).padStart(2, "0")}`;
    }
  }

  return currentMonth();
}
