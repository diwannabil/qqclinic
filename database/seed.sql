-- ============================================================================
-- QQ CLINIC — Data Dummy Awal (Seeder)
-- ----------------------------------------------------------------------------
-- Acuan: Perancangan Sistem Informasi Antrean [QQ Clinic]
--        Bab VI Subbab 6.3 (Tabel 6.2) — struktur delapan tabel
--
-- Berkas ini idempoten: dapat dijalankan berulang kali. Baris dengan UUID tetap
-- akan diperbarui (upsert), sehingga kredensial demo selalu sesuai dokumentasi.
--
-- AKUN DEMO (password disimpan sebagai hash Bcrypt):
--   Super Admin : superadmin@qqclinic.test / Admin123!
--   Admin       : admin@qqclinic.test      / Admin123!
--   Dokter      : doctor.andi@qqclinic.test / Dokter123!
--                 doctor.siti@qqclinic.test / Dokter123!
--                 doctor.budi@qqclinic.test / Dokter123!
--   Pasien      : pasien.dewi@qqclinic.test / Pasien123!
--                 pasien.agus@qqclinic.test / Pasien123!
--                 pasien.rizky@qqclinic.test / Pasien123!
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. users
-- ---------------------------------------------------------------------------
INSERT INTO users (id, name, email, password, role, is_active, last_login_at)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'Rina Kartika',
   'superadmin@qqclinic.test',
   '$2b$10$x0EVRiEYkixIy3LWJ2vjNukqDkByHgKZiqLgLjvOBNkvFHqiY4GQe',
   'super_admin', TRUE, now() - INTERVAL '1 hour'),

  ('10000000-0000-4000-8000-000000000002', 'Nadia Puspita',
   'admin@qqclinic.test',
   '$2b$10$KdGY3225yxAvSljYR0lKqemFbGpFLKw4FUSsmMxFA8T465A3M04yy',
   'admin', TRUE, now() - INTERVAL '2 hours'),

  ('10000000-0000-4000-8000-000000000003', 'dr. Andi Pratama, Sp.PD',
   'doctor.andi@qqclinic.test',
   '$2b$10$aZxP5GG5gi4EVQliY40YlOG4BXJWTK2qit08iT/HiOIh0IAZO7H8a',
   'doctor', TRUE, now() - INTERVAL '30 minutes'),

  ('10000000-0000-4000-8000-000000000004', 'dr. Siti Rahmawati',
   'doctor.siti@qqclinic.test',
   '$2b$10$ZFEhYCaJAbDruwTVLrFhb.SdONcofLI5MXbShXBuqdrMYmQIQjkeG',
   'doctor', TRUE, now() - INTERVAL '45 minutes'),

  ('10000000-0000-4000-8000-000000000005', 'dr. Budi Santoso, Sp.A',
   'doctor.budi@qqclinic.test',
   '$2b$10$KAJW3CEcI7Undq49J8mvWeIYWmTvf0Gzw7TQ.iIOxKJN1Aa79cGiK',
   'doctor', TRUE, now() - INTERVAL '3 days'),

  ('10000000-0000-4000-8000-000000000006', 'Dewi Lestari',
   'pasien.dewi@qqclinic.test',
   '$2b$10$MjSU86.i1orCGMPP0iW3qu/UGaBhvh8BFNkkE7B/WgfUCDp.DZLte',
   'patient', TRUE, now() - INTERVAL '1 day'),

  ('10000000-0000-4000-8000-000000000007', 'Agus Setiawan',
   'pasien.agus@qqclinic.test',
   '$2b$10$/2OCrRNCDsqcII6g5gAiSu6pMLDTk8ZJ/sau6X2j2dIDjUmNP.nNK',
   'patient', TRUE, now() - INTERVAL '2 days'),

  ('10000000-0000-4000-8000-000000000008', 'Rizky Maulana',
   'pasien.rizky@qqclinic.test',
   '$2b$10$bnmM2buPOOX8opzo1w67n.ARYrkPP4BSAtwv4glwkhBSlbEBQsI12',
   'patient', TRUE, now() - INTERVAL '5 days')
ON CONFLICT (id) DO UPDATE SET
  name          = EXCLUDED.name,
  email         = EXCLUDED.email,
  password      = EXCLUDED.password,
  role          = EXCLUDED.role,
  is_active     = EXCLUDED.is_active,
  last_login_at = EXCLUDED.last_login_at;

-- ---------------------------------------------------------------------------
-- 2. patients (relasi 1:1 ke users)
-- ---------------------------------------------------------------------------
INSERT INTO patients (id, user_id, nik, phone, birth_date, gender, blood_type, address)
VALUES
  ('20000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000006',
   '3273015201900001', '081234567801', DATE '1990-01-12', 'P', 'A',
   'Jl. Cihideung No. 12, Tasikmalaya'),

  ('20000000-0000-4000-8000-000000000002',
   '10000000-0000-4000-8000-000000000007',
   '3273021505880002', '081234567802', DATE '1988-05-15', 'L', 'O',
   'Jl. Sutisna Senjaya No. 45, Tasikmalaya'),

  ('20000000-0000-4000-8000-000000000003',
   '10000000-0000-4000-8000-000000000008',
   '3273032009150003', '081234567803', DATE '2015-09-20', 'L', 'B',
   'Jl. Bebedahan No. 8, Tasikmalaya')
ON CONFLICT (id) DO UPDATE SET
  user_id    = EXCLUDED.user_id,
  nik        = EXCLUDED.nik,
  phone      = EXCLUDED.phone,
  birth_date = EXCLUDED.birth_date,
  gender     = EXCLUDED.gender,
  blood_type = EXCLUDED.blood_type,
  address    = EXCLUDED.address;

-- ---------------------------------------------------------------------------
-- 3. doctors (relasi 1:1 ke users)
-- ---------------------------------------------------------------------------
INSERT INTO doctors (id, user_id, sip_number, specialty, room_name, phone)
VALUES
  ('30000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000003',
   'SIP-3273-2026-001', 'Spesialis Penyakit Dalam', 'Poli 1', '081298765401'),

  ('30000000-0000-4000-8000-000000000002',
   '10000000-0000-4000-8000-000000000004',
   'SIP-3273-2026-002', 'Dokter Umum', 'Poli 2', '081298765402'),

  ('30000000-0000-4000-8000-000000000003',
   '10000000-0000-4000-8000-000000000005',
   'SIP-3273-2026-003', 'Spesialis Anak', 'Poli 3', '081298765403')
ON CONFLICT (id) DO UPDATE SET
  user_id    = EXCLUDED.user_id,
  sip_number = EXCLUDED.sip_number,
  specialty  = EXCLUDED.specialty,
  room_name  = EXCLUDED.room_name,
  phone      = EXCLUDED.phone;

-- ---------------------------------------------------------------------------
-- 4. doctor_schedules — jadwal praktik mingguan (1 = Senin ... 7 = Minggu)
-- ---------------------------------------------------------------------------
INSERT INTO doctor_schedules (id, doctor_id, day_of_week, start_time, end_time, quota, is_available)
VALUES
  -- dr. Andi Pratama (Penyakit Dalam)
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 1, TIME '08:00', TIME '12:00', 20, TRUE),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', 3, TIME '16:00', TIME '20:00', 15, TRUE),
  ('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001', 5, TIME '08:00', TIME '11:00', 12, TRUE),

  -- dr. Siti Rahmawati (Dokter Umum)
  ('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000002', 1, TIME '08:00', TIME '13:00', 25, TRUE),
  ('40000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000002', 2, TIME '08:00', TIME '13:00', 25, TRUE),
  ('40000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000002', 3, TIME '08:00', TIME '13:00', 25, TRUE),
  ('40000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000002', 4, TIME '08:00', TIME '13:00', 25, TRUE),
  ('40000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000002', 5, TIME '08:00', TIME '11:00', 20, TRUE),

  -- dr. Budi Santoso (Spesialis Anak)
  ('40000000-0000-4000-8000-000000000009', '30000000-0000-4000-8000-000000000003', 2, TIME '09:00', TIME '13:00', 18, TRUE),
  ('40000000-0000-4000-8000-000000000010', '30000000-0000-4000-8000-000000000003', 4, TIME '09:00', TIME '13:00', 18, TRUE),
  ('40000000-0000-4000-8000-000000000011', '30000000-0000-4000-8000-000000000003', 6, TIME '08:00', TIME '12:00', 15, TRUE)
ON CONFLICT (id) DO UPDATE SET
  doctor_id    = EXCLUDED.doctor_id,
  day_of_week  = EXCLUDED.day_of_week,
  start_time   = EXCLUDED.start_time,
  end_time     = EXCLUDED.end_time,
  quota        = EXCLUDED.quota,
  is_available = EXCLUDED.is_available;

-- Sesi tambahan "hari ini" agar data antrean demo selalu relevan kapan pun
-- seeder dijalankan. Sesi dimulai 13:00 sehingga tidak bertabrakan dengan
-- jadwal tetap di atas (08:00 / 09:00 / 16:00).
INSERT INTO doctor_schedules (id, doctor_id, day_of_week, start_time, end_time, quota, is_available)
VALUES
  ('40000000-0000-4000-8000-000000000099', '30000000-0000-4000-8000-000000000001',
   EXTRACT(ISODOW FROM CURRENT_DATE)::smallint, TIME '13:00', TIME '17:00', 20, TRUE),
  ('40000000-0000-4000-8000-000000000098', '30000000-0000-4000-8000-000000000002',
   EXTRACT(ISODOW FROM CURRENT_DATE)::smallint, TIME '13:00', TIME '17:00', 20, TRUE),
  ('40000000-0000-4000-8000-000000000097', '30000000-0000-4000-8000-000000000003',
   EXTRACT(ISODOW FROM CURRENT_DATE)::smallint, TIME '13:00', TIME '17:00', 15, TRUE)
ON CONFLICT (id) DO UPDATE SET
  doctor_id    = EXCLUDED.doctor_id,
  day_of_week  = EXCLUDED.day_of_week,
  start_time   = EXCLUDED.start_time,
  end_time     = EXCLUDED.end_time,
  quota        = EXCLUDED.quota,
  is_available = EXCLUDED.is_available;

-- ---------------------------------------------------------------------------
-- 5. queues — contoh antrean pada tanggal berjalan
-- ---------------------------------------------------------------------------
INSERT INTO queues (id, patient_id, schedule_id, queue_number, visit_date, queue_type, status, created_at)
VALUES
  ('50000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000099',
   'A-001', CURRENT_DATE, 'online', 'selesai', CURRENT_DATE + TIME '08:05'),

  ('50000000-0000-4000-8000-000000000002',
   '20000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000099',
   'A-002', CURRENT_DATE, 'walk_in', 'diperiksa', CURRENT_DATE + TIME '08:20'),

  ('50000000-0000-4000-8000-000000000003',
   '20000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000098',
   'A-003', CURRENT_DATE, 'online', 'menunggu', CURRENT_DATE + TIME '08:35'),

  ('50000000-0000-4000-8000-000000000004',
   '20000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000098',
   'A-004', CURRENT_DATE, 'online', 'dipanggil', CURRENT_DATE + TIME '09:10'),

  ('50000000-0000-4000-8000-000000000005',
   '20000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000097',
   'A-005', CURRENT_DATE, 'online', 'dilewati', CURRENT_DATE + TIME '09:20')
ON CONFLICT (id) DO UPDATE SET
  patient_id   = EXCLUDED.patient_id,
  schedule_id  = EXCLUDED.schedule_id,
  queue_number = EXCLUDED.queue_number,
  visit_date   = EXCLUDED.visit_date,
  queue_type   = EXCLUDED.queue_type,
  status       = EXCLUDED.status,
  created_at   = EXCLUDED.created_at;

-- ---------------------------------------------------------------------------
-- 6. medical_records — contoh hasil pemeriksaan untuk antrean A-001
-- ---------------------------------------------------------------------------
INSERT INTO medical_records (
  id, queue_id, doctor_id, vital_signs, complaints, physical_exam,
  diagnosis, prescription, notes, created_at
)
VALUES (
  '60000000-0000-4000-8000-000000000001',
  '50000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  '{
     "blood_pressure": "120/80",
     "heart_rate": 78,
     "temperature": 36.5,
     "respiratory_rate": 18,
     "weight_kg": 58,
     "height_cm": 160
   }'::jsonb,
  'Demam dan nyeri tenggorokan sejak 3 hari yang lalu.',
  'Faring hiperemis, tonsil T1-T1, tidak ada pembesaran kelenjar getah bening.',
  'J06.9',
  'Paracetamol 500 mg 3x1 (sesudah makan); Amoksisilin 500 mg 3x1 (habiskan).',
  'Kontrol kembali dalam 3 hari apabila keluhan menetap.',
  CURRENT_DATE + TIME '08:40'
)
ON CONFLICT (id) DO UPDATE SET
  queue_id      = EXCLUDED.queue_id,
  doctor_id     = EXCLUDED.doctor_id,
  vital_signs   = EXCLUDED.vital_signs,
  complaints    = EXCLUDED.complaints,
  physical_exam = EXCLUDED.physical_exam,
  diagnosis     = EXCLUDED.diagnosis,
  prescription  = EXCLUDED.prescription,
  notes         = EXCLUDED.notes;

-- ---------------------------------------------------------------------------
-- 7. activity_logs — contoh jejak audit
-- ---------------------------------------------------------------------------
INSERT INTO activity_logs (id, user_id, action, module, status, created_at)
VALUES
  ('70000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000001',
   'Login ke sistem', 'Autentikasi', 'success', now() - INTERVAL '3 hours'),

  ('70000000-0000-4000-8000-000000000002',
   '10000000-0000-4000-8000-000000000002',
   'Menambahkan data pasien baru', 'Manajemen Pasien', 'success', now() - INTERVAL '2 hours 20 minutes'),

  ('70000000-0000-4000-8000-000000000003',
   '10000000-0000-4000-8000-000000000002',
   'Memanggil antrean A-004', 'Antrean', 'success', now() - INTERVAL '90 minutes'),

  ('70000000-0000-4000-8000-000000000004',
   '10000000-0000-4000-8000-000000000003',
   'Menyimpan hasil pemeriksaan A-001', 'Rekam Medis', 'success', now() - INTERVAL '60 minutes'),

  ('70000000-0000-4000-8000-000000000005',
   '10000000-0000-4000-8000-000000000001',
   'Memperbarui konfigurasi sistem', 'Konfigurasi Sistem', 'success', now() - INTERVAL '30 minutes'),

  ('70000000-0000-4000-8000-000000000006',
   '10000000-0000-4000-8000-000000000002',
   'Percobaan login dengan kata sandi salah', 'Autentikasi', 'failed', now() - INTERVAL '20 minutes')
ON CONFLICT (id) DO UPDATE SET
  user_id    = EXCLUDED.user_id,
  action     = EXCLUDED.action,
  module     = EXCLUDED.module,
  status     = EXCLUDED.status,
  created_at = EXCLUDED.created_at;

-- ---------------------------------------------------------------------------
-- 8. system_settings — konfigurasi awal klinik (satu baris)
-- ---------------------------------------------------------------------------
INSERT INTO system_settings (
  id, clinic_name, queue_prefix, service_duration_mins,
  enable_email_notif, enable_wa_notif,
  clinic_description, logo_url, app_version, admin_email,
  notification_template, theme_mode, language
)
VALUES (
  1, 'QQ Clinic', 'A', 15,
  TRUE, FALSE,
  'Klinik layanan kesehatan umum dan spesialis di Tasikmalaya.',
  NULL, '1.0.0', 'admin@qqclinic.test',
  'Halo {nama}, nomor antrean Anda {nomor} untuk {dokter} pada {tanggal}. Mohon hadir 10 menit sebelum jadwal.',
  'light', 'id'
)
ON CONFLICT (id) DO UPDATE SET
  clinic_name           = EXCLUDED.clinic_name,
  queue_prefix          = EXCLUDED.queue_prefix,
  service_duration_mins = EXCLUDED.service_duration_mins,
  enable_email_notif    = EXCLUDED.enable_email_notif,
  enable_wa_notif       = EXCLUDED.enable_wa_notif,
  clinic_description    = EXCLUDED.clinic_description,
  logo_url              = EXCLUDED.logo_url,
  app_version           = EXCLUDED.app_version,
  admin_email           = EXCLUDED.admin_email,
  notification_template = EXCLUDED.notification_template,
  theme_mode            = EXCLUDED.theme_mode,
  language              = EXCLUDED.language;


-- ---------------------------------------------------------------------------
-- 9. role_permissions ? matriks hak akses default (RBAC)
-- ---------------------------------------------------------------------------
INSERT INTO role_permissions (role, module, can_view, can_create, can_update, can_delete)
VALUES
  -- Super Admin: akses penuh
  ('super_admin','dashboard',TRUE,FALSE,FALSE,FALSE),
  ('super_admin','users',TRUE,TRUE,TRUE,TRUE),
  ('super_admin','permissions',TRUE,TRUE,TRUE,FALSE),
  ('super_admin','settings',TRUE,FALSE,TRUE,FALSE),
  ('super_admin','logs',TRUE,FALSE,FALSE,FALSE),
  ('super_admin','pasien',TRUE,TRUE,TRUE,TRUE),
  ('super_admin','dokter',TRUE,TRUE,TRUE,TRUE),
  ('super_admin','jadwal',TRUE,TRUE,TRUE,TRUE),
  ('super_admin','antrean',TRUE,TRUE,TRUE,TRUE),
  ('super_admin','rekam_medis',TRUE,FALSE,FALSE,FALSE),

  -- Admin/Petugas Klinik
  ('admin','dashboard',TRUE,FALSE,FALSE,FALSE),
  ('admin','pasien',TRUE,TRUE,TRUE,FALSE),
  ('admin','dokter',TRUE,TRUE,TRUE,FALSE),
  ('admin','jadwal',TRUE,TRUE,TRUE,TRUE),
  ('admin','antrean',TRUE,TRUE,TRUE,TRUE),
  ('admin','rekam_medis',FALSE,FALSE,FALSE,FALSE),
  ('admin','users',FALSE,FALSE,FALSE,FALSE),
  ('admin','permissions',FALSE,FALSE,FALSE,FALSE),
  ('admin','settings',FALSE,FALSE,FALSE,FALSE),
  ('admin','logs',FALSE,FALSE,FALSE,FALSE),

  -- Dokter
  ('doctor','dashboard',TRUE,FALSE,FALSE,FALSE),
  ('doctor','antrean',TRUE,FALSE,TRUE,FALSE),
  ('doctor','rekam_medis',TRUE,TRUE,FALSE,FALSE),
  ('doctor','pasien',TRUE,FALSE,FALSE,FALSE),
  ('doctor','jadwal',TRUE,FALSE,FALSE,FALSE),
  ('doctor','dokter',FALSE,FALSE,FALSE,FALSE),
  ('doctor','users',FALSE,FALSE,FALSE,FALSE),
  ('doctor','permissions',FALSE,FALSE,FALSE,FALSE),
  ('doctor','settings',FALSE,FALSE,FALSE,FALSE),
  ('doctor','logs',FALSE,FALSE,FALSE,FALSE),

  -- Pasien
  ('patient','dashboard',TRUE,FALSE,FALSE,FALSE),
  ('patient','jadwal',TRUE,FALSE,FALSE,FALSE),
  ('patient','antrean',TRUE,TRUE,FALSE,FALSE),
  ('patient','rekam_medis',TRUE,FALSE,FALSE,FALSE),
  ('patient','pasien',FALSE,FALSE,TRUE,FALSE),
  ('patient','dokter',FALSE,FALSE,FALSE,FALSE),
  ('patient','users',FALSE,FALSE,FALSE,FALSE),
  ('patient','permissions',FALSE,FALSE,FALSE,FALSE),
  ('patient','settings',FALSE,FALSE,FALSE,FALSE),
  ('patient','logs',FALSE,FALSE,FALSE,FALSE)
ON CONFLICT (role, module) DO UPDATE SET
  can_view = EXCLUDED.can_view,
  can_create = EXCLUDED.can_create,
  can_update = EXCLUDED.can_update,
  can_delete = EXCLUDED.can_delete;

-- Selaraskan sequence dengan baris tunggal id = 1.
SELECT setval(pg_get_serial_sequence('system_settings', 'id'), 1, TRUE);

COMMIT;
