# E-Cash

Aplikasi web pencatatan keuangan pribadi (pemasukan/pengeluaran) berbasis Next.js + MySQL.

## Fitur

- Akun per pengguna (daftar, masuk, keluar) — data tiap pengguna terpisah.
- Pencatatan transaksi pemasukan & pengeluaran per kategori.
- Riwayat transaksi (filter/bulan) dan kalender.
- Grafik ringkasan per kategori + halaman detail kategori.
- Laporan & statistik bulanan.
- Kategori bawaan + kategori kustom.

## Menjalankan secara lokal

### Prasyarat
- Node.js (LTS) dan npm
- MySQL/MariaDB

### 1) Siapkan database
1. Buat sebuah database MySQL kosong (nama bebas).
2. Jalankan skrip `database/schema.sql` pada database tersebut untuk membuat tabel yang dibutuhkan.

> Catatan: skema ini untuk instalasi baru (multi-user). Jangan jalankan pada database produksi yang sudah berisi data tanpa migrasi/backup.

### 2) Konfigurasi environment
Buat file `.env.local` di dalam folder aplikasi (`e-cash-init/`) berdasarkan `.env.example`, lalu isi nilai koneksi database milikmu.

Variabel yang digunakan:
- `ECASH_DB_HOST`
- `ECASH_DB_PORT`
- `ECASH_DB_USER`
- `ECASH_DB_PASSWORD`
- `ECASH_DB_NAME`

### 3) Install & jalankan
```bash
cd e-cash-init
npm install
npm run dev
```
Buka `http://localhost:3000`.

## Deploy / hosting

- Set environment variable di platform hosting (Vercel/dll) sesuai daftar di atas.
- Jalankan migrasi skema (`database/schema.sql`) pada database MySQL yang dipakai produksi.
- Pastikan aplikasi diakses lewat HTTPS agar cookie sesi terlindungi.

## Keamanan (ringkas)

- Password disimpan sebagai hash (bukan plain text).
- Sesi menggunakan cookie `HttpOnly` (dan `secure` di production).
- Query data selalu dipisahkan per akun (`user_id`).
- Jangan pernah commit file `.env*` atau kredensial database.

## Struktur repo

- `e-cash-init/` — aplikasi Next.js
- `database/schema.sql` — skema database (tanpa data/rahasia)
