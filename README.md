# QQ Clinic ? Aplikasi Antrean & Manajemen Klinik

Aplikasi web untuk digitalisasi pendaftaran antrean, manajemen jadwal dokter, pemeriksaan/rekam medis, dan administrasi klinik QQ Clinic. Proyek ini mengacu pada dokumen **Perancangan Sistem Informasi Antrean [QQ Clinic]** sebagai *single source of truth*.

## Stack (Bab VI Subbab 6.2)
- **Frontend:** React + Vite + Tailwind CSS (SPA, responsive)
- **Backend:** Node.js + Express.js (REST API, JWT + RBAC)
- **Database:** PostgreSQL (Supabase)
- **Auth/Security:** JWT, bcrypt, role-based access control, audit log

## Struktur Proyek
```text
.
??? api/                 # Vercel serverless entrypoint (membungkus backend Express)
??? backend/             # REST API (Express)
?   ??? src/
?   ?   ??? config/      # env & koneksi PostgreSQL (Supabase)
?   ?   ??? controllers/ # logic endpoint
?   ?   ??? middleware/  # auth JWT/RBAC + error handler
?   ?   ??? routes/      # route modul API
?   ?   ??? scripts/     # migrate/seed/check-db
?   ?   ??? utils/       # helper (httpError, logger, validasi, queue)
?   ??? .env.example
??? database/
?   ??? schema.sql       # DDL 8 tabel + role_permissions (Bab VI 6.3)
?   ??? seed.sql         # data dummy awal (idempoten)
??? frontend/            # React + Vite + Tailwind
?   ??? .env.example
??? vercel.json          # routing frontend + serverless backend
```

## Prasyarat
- Node.js 20+ dan npm
- Akun/proyek Supabase (PostgreSQL)

## 1. Konfigurasi Environment
> File `.env` **jangan di-commit** (sudah ada di `.gitignore`). Gunakan `.env.example` sebagai template.

### Backend (`backend/.env`)
Salin `backend/.env.example` menjadi `backend/.env`, lalu isi:
```env
NODE_ENV=development
PORT=5000
CORS_ORIGIN=http://localhost:5173

SUPABASE_URL=https://poylwznvamntcnxraepi.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_EyYv__iuTakLvHgsJRVTmg_CdI7tQcY

# GANTI password dengan password database Supabase project kamu
DATABASE_URL=postgresql://postgres.poylwznvamntcnxraepi:[PASSWORD_DB_SUPABASE]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres

JWT_SECRET=ganti-dengan-secret-acak-yang-kuat
JWT_EXPIRES_IN=1d
```

Catatan koneksi Supabase:
- `backend/src/config/db.js` otomatis mengaktifkan SSL (`rejectUnauthorized: false`) untuk host non-lokal (Supabase).
- Jika region project berbeda, sesuaikan host pooler Supabase pada `DATABASE_URL`.
- Jika pooler (port 6543) bermasalah, coba direct connection (port 5432) dari dashboard Supabase.

### Frontend (`frontend/.env`)
Salin `frontend/.env.example` menjadi `frontend/.env`:
```env
VITE_API_BASE_URL=/api
VITE_SUPABASE_URL=https://poylwznvamntcnxraepi.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_EyYv__iuTakLvHgsJRVTmg_CdI7tQcY
```

## 2. Install Dependency
```bash
npm --prefix backend install
npm --prefix frontend install
```

## 3. Migrasi & Seed Database Supabase
Pastikan `DATABASE_URL` di `backend/.env` sudah berisi password Supabase yang benar.

```bash
# Cek koneksi database
npm --prefix backend run db:check

# Jalankan migrasi schema (membuat tabel)
npm --prefix backend run db:migrate

# Jalankan seeder data dummy
npm --prefix backend run db:seed

# Atau reset ulang schema + seed sekaligus (development only)
npm --prefix backend run db:reset
```

Script migrasi membaca `database/schema.sql` dan seeder membaca `database/seed.sql`, lalu mengeksekusinya ke PostgreSQL Supabase.

Tabel yang dibuat (Bab VI 6.3): `users`, `patients`, `doctors`, `doctor_schedules`, `queues`, `medical_records`, `activity_logs`, `system_settings`, serta `role_permissions` (matriks RBAC).

## 4. Menjalankan Aplikasi (Development)
Jalankan di 2 terminal:

```bash
# Terminal 1 - Backend (http://localhost:5000)
npm --prefix backend run dev

# Terminal 2 - Frontend (http://localhost:5173)
npm --prefix frontend run dev
```

Frontend mem-proxy `/api` ke backend lokal (lihat `frontend/vite.config.js`).

## 5. Build
```bash
npm --prefix frontend run build
```

## Akun Dummy (Seeder)
| Role | Email | Password |
|---|---|---|
| Super Admin | `superadmin@qqclinic.test` | `Admin123!` |
| Admin/Petugas | `admin@qqclinic.test` | `Admin123!` |
| Dokter | `doctor.andi@qqclinic.test` | `Dokter123!` |
| Dokter | `doctor.siti@qqclinic.test` | `Dokter123!` |
| Dokter | `doctor.budi@qqclinic.test` | `Dokter123!` |
| Pasien | `pasien.dewi@qqclinic.test` | `Pasien123!` |
| Pasien | `pasien.agus@qqclinic.test` | `Pasien123!` |
| Pasien | `pasien.rizky@qqclinic.test` | `Pasien123!` |

## Ringkasan Fitur
### Backend (REST API)
- **Auth (Tabel 6.3):** register, login, me, logout (JWT + bcrypt + RBAC).
- **Master Data (Tabel 6.4):** CRUD pasien, dokter, jadwal dokter + validasi bentrok jadwal.
- **Antrean (Tabel 6.5):** ambil nomor antrean otomatis (`A-001`), validasi kuota harian, status antrean (Menunggu/Dipanggil/Diperiksa/Dilewati/Selesai), daftar antrean hari ini, status antrean pasien.
- **Rekam Medis (Tabel 6.6):** simpan pemeriksaan dokter (vital, keluhan, fisik, diagnosis ICD-10, resep), otomatis selesaikan antrean, riwayat rekam medis pasien.
- **Admin Sistem (Tabel 6.7):** manajemen user + toggle aktif/nonaktif, matriks hak akses (RBAC), konfigurasi sistem, audit log aktivitas.

### Frontend (4 Role)
- **Publik/Auth:** Landing page, login, registrasi pasien (redirect sesuai role).
- **Pasien:** dashboard, jadwal dokter, pendaftaran antrean, status/pemantauan antrean.
- **Admin/Petugas:** dashboard operasional, kelola & panggil antrean (panggil/panggil ulang/masuk ruang/lewati), kelola jadwal, manajemen pasien & dokter.
- **Dokter:** daftar antrean pasien, form pemeriksaan (vital, keluhan, fisik, diagnosis, resep, simpan & selesaikan).
- **Super Admin:** dashboard + grafik/log aktivitas, manajemen akun pengguna, pengaturan hak akses, konfigurasi sistem.

### UX/Keamanan (Tabel 7.1 / 7.2)
- Validasi form client-side, loading state tombol submit, toast notification.
- Dialog konfirmasi untuk aksi krusial (hapus/nonaktifkan/lewati/reset).
- Auto-logout saat token JWT kedaluwarsa/401.
- CORS dibatasi origin frontend, helmet, password hashing bcrypt, parameterized SQL.

## Deployment (Bab VIII 8.3)
- `vercel.json` mengarahkan `/api/*` ke serverless function (`api/index.js`) dan SPA fallback ke `index.html`.
- Set environment variables di Vercel (DATABASE_URL, JWT_SECRET, SUPABASE_*, dll) sesuai `backend/.env.example`.
