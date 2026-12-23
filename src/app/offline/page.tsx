import Link from "next/link";

export const metadata = {
  title: "Offline",
};

export default function OfflinePage() {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <h1 className="text-xl font-semibold text-ink">Kamu sedang offline</h1>
      <p className="max-w-sm text-sm text-muted">
        Halaman ini butuh koneksi internet. Cek jaringanmu lalu coba lagi.
      </p>
      <Link
        href="/riwayat"
        className="rounded-lg bg-brand-strong px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand"
      >
        Coba lagi
      </Link>
    </div>
  );
}
