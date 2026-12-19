# E-Cash

Aplikasi pencatatan pemasukan dan pengeluaran berbasis Next.js App Router dengan MySQL.

## Menjalankan aplikasi

Pastikan MySQL berjalan dan database sudah dibuat dari `../database/schema.sql`.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Halaman utama akan mengarahkan ke `/riwayat`.

## Konfigurasi database

Koneksi memakai variabel lingkungan berikut. Nilai default cocok untuk Laravel/Laragon lokal:

| Variabel | Default |
| --- | --- |
| `ECASH_DB_HOST` | `127.0.0.1` |
| `ECASH_DB_PORT` | `3306` |
| `ECASH_DB_USER` | `root` |
| `ECASH_DB_PASSWORD` | string kosong |
| `ECASH_DB_NAME` | `ecash` |

## Halaman

- `/riwayat` — navigasi bulan, ringkasan pemasukan/pengeluaran/saldo, filter tipe, edit dan hapus transaksi.
- `/grafik` — donut chart Recharts untuk bulan aktif, rincian kategori (ikon, warna, persentase, nominal) diurutkan terbesar.
- `/tambah` — form transaksi dengan date picker, pilihan kategori bawaan, dan tambah kategori pengeluaran kustom.

Ikon memakai Lucide React. Mutasi database memakai Server Actions App Router; skema database tidak diubah dari `database/schema.sql`.

## Perintah

```bash
npm run dev    # development server
npm run build  # production build
npm run lint   # ESLint
```
