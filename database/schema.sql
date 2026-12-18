-- ============================================================================
-- QQ CLINIC — Skema Basis Data PostgreSQL
-- ----------------------------------------------------------------------------
-- Acuan : Perancangan Sistem Informasi Antrean [QQ Clinic]
--         Bab VI Subbab 6.3 — Gambar 6.2 (ERD) & Tabel 6.2, hlm. 71–74
-- Target: PostgreSQL 15+ / Supabase
--
-- PERINGATAN
-- Berkas ini bersifat development-only: seluruh tabel aplikasi dihapus lebih
-- dahulu (DROP ... CASCADE) agar skema dapat dijalankan ulang dengan bersih.
-- Jangan dijalankan pada basis data produksi yang sudah berisi data.
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 0. Pembersihan (urutan terbalik mengikuti ketergantungan FK)
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS medical_records CASCADE;
DROP TABLE IF EXISTS queues CASCADE;
DROP TABLE IF EXISTS doctor_schedules CASCADE;
DROP TABLE IF EXISTS doctors CASCADE;
DROP TABLE IF EXISTS patients CASCADE;
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS system_settings CASCADE;
DROP TABLE IF EXISTS users CASCADE;

DROP FUNCTION IF EXISTS set_updated_at() CASCADE;

DROP TYPE IF EXISTS activity_status CASCADE;
DROP TYPE IF EXISTS queue_status CASCADE;
DROP TYPE IF EXISTS queue_type CASCADE;
DROP TYPE IF EXISTS user_role CASCADE;

-- ---------------------------------------------------------------------------
-- 1. Tipe ENUM
-- ---------------------------------------------------------------------------
-- Nilai peran memakai istilah teknis (dipakai pada JWT & middleware RBAC).
-- Pemetaan label antarmuka:
--   patient     -> Pasien
--   admin       -> Admin/Petugas Klinik
--   doctor      -> Dokter
--   super_admin -> Super Admin
CREATE TYPE user_role AS ENUM ('patient', 'admin', 'doctor', 'super_admin');

-- Jenis pendaftaran antrean (Tabel 6.2: Online / Walk-in).
CREATE TYPE queue_type AS ENUM ('online', 'walk_in');

-- Status pelayanan antrean sesuai alur Subbab 3.5.9–3.5.15.
CREATE TYPE queue_status AS ENUM (
  'menunggu',
  'dipanggil',
  'diperiksa',
  'dilewati',
  'selesai'
);

-- Status hasil pencatatan aktivitas (audit trail, Subbab 7.2).
CREATE TYPE activity_status AS ENUM ('success', 'failed');

-- ---------------------------------------------------------------------------
-- 2. users — akun autentikasi & peran seluruh pengguna
-- ---------------------------------------------------------------------------
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password      TEXT NOT NULL,               -- hash Bcrypt, bukan plaintext (Subbab 7.2)
  role          user_role NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT users_name_not_blank CHECK (length(btrim(name)) > 0),
  CONSTRAINT users_email_format
    CHECK (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  CONSTRAINT users_password_hashed CHECK (length(password) >= 50)
);

-- Email unik tanpa membedakan huruf besar/kecil.
CREATE UNIQUE INDEX users_email_unique_idx ON users (lower(email));
CREATE INDEX users_role_idx ON users (role);
CREATE INDEX users_active_idx ON users (is_active);

COMMENT ON TABLE users IS
  'Akun autentikasi & peran pengguna (Tabel 6.2, relasi 1:1 ke patients/doctors)';

-- ---------------------------------------------------------------------------
-- 3. patients — profil pasien (relasi 1:1 dengan users)
-- ---------------------------------------------------------------------------
CREATE TABLE patients (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  nik        CHAR(16),
  phone      VARCHAR(20),
  birth_date DATE,
  gender     CHAR(1),                        -- L = Laki-laki, P = Perempuan
  blood_type VARCHAR(3),
  address    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT patients_user_unique UNIQUE (user_id),
  CONSTRAINT patients_nik_unique UNIQUE (nik),
  CONSTRAINT patients_nik_digits CHECK (nik IS NULL OR nik ~ '^[0-9]{16}$'),
  CONSTRAINT patients_gender_check CHECK (gender IS NULL OR gender IN ('L', 'P')),
  CONSTRAINT patients_blood_type_check
    CHECK (blood_type IS NULL OR blood_type IN ('A', 'B', 'AB', 'O'))
);

COMMENT ON TABLE patients IS
  'Profil lengkap pasien yang terdaftar (Tabel 6.2, relasi 1:1 users -> patients)';

-- ---------------------------------------------------------------------------
-- 4. doctors — profil dokter (relasi 1:1 dengan users)
-- ---------------------------------------------------------------------------
CREATE TABLE doctors (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  sip_number VARCHAR(50) NOT NULL,           -- Surat Izin Praktik (Subbab 7.2)
  specialty  VARCHAR(100),
  room_name  VARCHAR(50),
  phone      VARCHAR(20),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT doctors_user_unique UNIQUE (user_id),
  CONSTRAINT doctors_sip_unique UNIQUE (sip_number),
  CONSTRAINT doctors_sip_not_blank CHECK (length(btrim(sip_number)) > 0)
);

COMMENT ON TABLE doctors IS
  'Data profil tenaga medis/dokter beserta spesialisasi & ruang praktik (Tabel 6.2)';

-- ---------------------------------------------------------------------------
-- 5. doctor_schedules — jadwal praktik mingguan (relasi 1:N doctors)
-- ---------------------------------------------------------------------------
CREATE TABLE doctor_schedules (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id    UUID NOT NULL REFERENCES doctors (id) ON DELETE CASCADE,
  -- ISO-8601: 1 = Senin ... 7 = Minggu
  day_of_week  SMALLINT NOT NULL,
  start_time   TIME NOT NULL,
  end_time     TIME NOT NULL,
  quota        SMALLINT NOT NULL DEFAULT 20, -- batas kuota pasien per hari praktik
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT doctor_schedules_day_check CHECK (day_of_week BETWEEN 1 AND 7),
  CONSTRAINT doctor_schedules_time_check CHECK (start_time < end_time),
  CONSTRAINT doctor_schedules_quota_check CHECK (quota > 0),
  -- Satu dokter tidak boleh punya dua sesi dengan hari & jam mulai identik.
  -- Deteksi bentrok rentang jam dilakukan pada lapisan Backend (Subbab 6.1, TC-03).
  CONSTRAINT doctor_schedules_slot_unique UNIQUE (doctor_id, day_of_week, start_time)
);

CREATE INDEX doctor_schedules_doctor_day_idx
  ON doctor_schedules (doctor_id, day_of_week);

COMMENT ON TABLE doctor_schedules IS
  'Jadwal praktik mingguan dokter, sesi jam praktik, dan kuota harian (Tabel 6.2)';

-- ---------------------------------------------------------------------------
-- 6. queues — transaksi pendaftaran antrean harian
-- ---------------------------------------------------------------------------
CREATE TABLE queues (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id   UUID NOT NULL REFERENCES patients (id) ON DELETE RESTRICT,
  schedule_id  UUID NOT NULL REFERENCES doctor_schedules (id) ON DELETE RESTRICT,
  queue_number VARCHAR(10) NOT NULL,          -- contoh: A-001
  visit_date   DATE NOT NULL,
  queue_type   queue_type NOT NULL DEFAULT 'online',
  status       queue_status NOT NULL DEFAULT 'menunggu',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Nomor antrean unik per jadwal per tanggal kunjungan.
  CONSTRAINT queues_number_unique UNIQUE (schedule_id, visit_date, queue_number),
  CONSTRAINT queues_number_format CHECK (queue_number ~ '^[A-Z0-9]{1,5}-[0-9]{1,4}$')
);

CREATE INDEX queues_visit_date_idx ON queues (visit_date, status);
CREATE INDEX queues_patient_idx ON queues (patient_id, created_at DESC);
CREATE INDEX queues_schedule_date_idx ON queues (schedule_id, visit_date);

COMMENT ON TABLE queues IS
  'Data transaksi pendaftaran antrean harian beserta status pelayanannya (Tabel 6.2)';

-- ---------------------------------------------------------------------------
-- 7. medical_records — hasil pemeriksaan / rekam medis (1:1 dengan queues)
-- ---------------------------------------------------------------------------
CREATE TABLE medical_records (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_id      UUID NOT NULL REFERENCES queues (id) ON DELETE CASCADE,
  doctor_id     UUID NOT NULL REFERENCES doctors (id) ON DELETE RESTRICT,
  vital_signs   JSONB NOT NULL DEFAULT '{}'::jsonb,
  complaints    TEXT,
  physical_exam TEXT,
  diagnosis     VARCHAR(10),                  -- kode ICD-10, contoh: J06.9
  prescription  TEXT,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT medical_records_queue_unique UNIQUE (queue_id),
  CONSTRAINT medical_records_vital_signs_object
    CHECK (jsonb_typeof(vital_signs) = 'object')
);

CREATE INDEX medical_records_doctor_idx
  ON medical_records (doctor_id, created_at DESC);

COMMENT ON TABLE medical_records IS
  'Catatan hasil pemeriksaan medis oleh dokter untuk setiap kunjungan (Tabel 6.2)';

-- ---------------------------------------------------------------------------
-- 8. activity_logs — jejak audit aktivitas pengguna
-- ---------------------------------------------------------------------------
CREATE TABLE activity_logs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- ON DELETE SET NULL: catatan audit tetap tersimpan meski akun dihapus.
  user_id    UUID REFERENCES users (id) ON DELETE SET NULL,
  action     VARCHAR(100) NOT NULL,
  module     VARCHAR(50) NOT NULL,
  status     activity_status NOT NULL DEFAULT 'success',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX activity_logs_created_idx ON activity_logs (created_at DESC);
CREATE INDEX activity_logs_user_idx ON activity_logs (user_id, created_at DESC);

COMMENT ON TABLE activity_logs IS
  'Riwayat aktivitas penting pengguna untuk audit & pemantauan Super Admin (Tabel 6.2)';

-- ---------------------------------------------------------------------------
-- 9. role_permissions ? matriks hak akses per peran (Subbab 5.2.6 / Tabel 6.7)
-- ---------------------------------------------------------------------------
CREATE TABLE role_permissions (
  id         SERIAL PRIMARY KEY,
  role       user_role NOT NULL,
  module     VARCHAR(60) NOT NULL,   -- contoh: dashboard, antrean, jadwal, pasien, rekam_medis, users, permissions, settings, logs
  can_view   BOOLEAN NOT NULL DEFAULT FALSE,
  can_create BOOLEAN NOT NULL DEFAULT FALSE,
  can_update BOOLEAN NOT NULL DEFAULT FALSE,
  can_delete BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT role_permissions_unique UNIQUE (role, module)
);

CREATE INDEX role_permissions_role_idx ON role_permissions (role);

COMMENT ON TABLE role_permissions IS
  'Matriks konfigurasi izin akses menu/aksi untuk setiap peran (Tabel 6.7)';

-- (trigger role_permissions_set_updated_at dibuat setelah fungsi set_updated_at didefinisikan)

-- ---------------------------------------------------------------------------
-- 9. system_settings — konfigurasi operasional klinik (satu baris, id = 1)
-- ---------------------------------------------------------------------------
CREATE TABLE system_settings (
  id                       SERIAL PRIMARY KEY,
  clinic_name              VARCHAR(150) NOT NULL DEFAULT 'QQ Clinic',
  queue_prefix             VARCHAR(5) NOT NULL DEFAULT 'A',
  service_duration_mins    SMALLINT NOT NULL DEFAULT 15,
  enable_email_notif       BOOLEAN NOT NULL DEFAULT FALSE,
  enable_wa_notif          BOOLEAN NOT NULL DEFAULT FALSE,

  -- Kolom pendukung halaman Konfigurasi Sistem (Subbab 5.2.6):
  clinic_description       TEXT,
  logo_url                 TEXT,
  app_version              VARCHAR(20) NOT NULL DEFAULT '1.0.0',
  admin_email              VARCHAR(150),
  notification_template    TEXT,
  theme_mode               VARCHAR(10) NOT NULL DEFAULT 'light',
  language                 VARCHAR(10) NOT NULL DEFAULT 'id',

  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Tabel konfigurasi global: hanya boleh berisi satu baris.
  CONSTRAINT system_settings_single_row CHECK (id = 1),
  CONSTRAINT system_settings_duration_check CHECK (service_duration_mins > 0),
  CONSTRAINT system_settings_prefix_check CHECK (queue_prefix ~ '^[A-Z0-9]{1,5}$'),
  CONSTRAINT system_settings_theme_check CHECK (theme_mode IN ('light', 'dark'))
);

COMMENT ON TABLE system_settings IS
  'Parameter konfigurasi operasional klinik (Tabel 6.2, single-row id = 1)';

-- Memperbarui updated_at secara otomatis pada setiap perubahan konfigurasi.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER role_permissions_set_updated_at
  BEFORE UPDATE ON role_permissions
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER system_settings_set_updated_at
  BEFORE UPDATE ON system_settings
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

COMMIT;
