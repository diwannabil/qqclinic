import bcrypt from "bcryptjs";
import { query, getClient } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, notFound, conflict } from "../utils/httpError.js";
import { requireFields, isValidEmail, normalizeEmail } from "../utils/validate.js";
import { logActivity } from "../utils/activityLog.js";

const safeUserSelect = `
  SELECT u.id, u.name, u.email, u.role, u.is_active, u.last_login_at, u.created_at,
         p.id AS patient_id, d.id AS doctor_id
  FROM users u
  LEFT JOIN patients p ON p.user_id = u.id
  LEFT JOIN doctors d ON d.user_id = u.id`;

export const listUsers = asyncHandler(async (req, res) => {
  const params = [];
  const conds = [];
  if (req.query.role) { params.push(String(req.query.role)); conds.push(`u.role = $${params.length}`); }
  if (req.query.status === 'active') conds.push('u.is_active = TRUE');
  if (req.query.status === 'inactive') conds.push('u.is_active = FALSE');
  if (req.query.q) {
    params.push(`%${String(req.query.q).trim()}%`);
    conds.push(`(u.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
  }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const { rows } = await query(`${safeUserSelect} ${where} ORDER BY u.created_at DESC`, params);
  res.json({ success: true, data: { users: rows } });
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body || {};
  requireFields(req.body, ["name", "email", "password", "role"]);
  const allowedRoles = ["admin", "doctor", "super_admin", "patient"];
  if (!allowedRoles.includes(role)) throw badRequest("Role tidak valid.");
  if (!isValidEmail(email)) throw badRequest("Format email tidak valid.");
  if (String(password).length < 8) throw badRequest("Kata sandi minimal 8 karakter.");

  const normalizedEmail = normalizeEmail(email);
  const exists = await query("SELECT id FROM users WHERE lower(email)=lower($1)", [normalizedEmail]);
  if (exists.rows[0]) throw conflict("Email sudah terdaftar.");

  const hashed = await bcrypt.hash(String(password), 10);
  const c = await getClient();
  try {
    await c.query("BEGIN");
    const u = await c.query(
      `INSERT INTO users (name,email,password,role,is_active) VALUES ($1,$2,$3,$4,TRUE)
       RETURNING id,name,email,role,is_active,last_login_at,created_at`,
      [String(name).trim(), normalizedEmail, hashed, role],
    );
    const user = u.rows[0];

    // If creating doctor/patient, create minimal profile row so system is consistent
    if (role === "doctor") {
      const sip = req.body.sipNumber ? String(req.body.sipNumber).trim() : `SIP-TEMP-${Date.now()}`;
      await c.query(
        `INSERT INTO doctors (user_id, sip_number, specialty, room_name, phone) VALUES ($1,$2,$3,$4,$5)`,
        [user.id, sip, req.body.specialty || null, req.body.roomName || null, req.body.phone || null],
      );
    }
    if (role === "patient") {
      await c.query(
        `INSERT INTO patients (user_id, nik, phone, birth_date, gender, blood_type, address) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [user.id, req.body.nik || null, req.body.phone || null, req.body.birthDate || null, req.body.gender || null, req.body.bloodType || null, req.body.address || null],
      );
    }
    await c.query("COMMIT");
    await logActivity({ userId: req.user.id, action: `Membuat akun pengguna: ${user.email} (${role})`, module: "Manajemen Pengguna" });
    res.status(201).json({ success: true, message: "Akun pengguna berhasil dibuat.", data: { user } });
  } catch (e) { await c.query("ROLLBACK"); throw e; } finally { c.release(); }
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rows } = await query("SELECT * FROM users WHERE id=$1", [id]);
  if (!rows[0]) throw notFound("Pengguna tidak ditemukan.");
  const cur = rows[0];
  const { name, email, role, password } = req.body || {};
  if (email && !isValidEmail(email)) throw badRequest("Format email tidak valid.");
  const normalizedEmail = email ? normalizeEmail(email) : cur.email;
  if (normalizedEmail !== normalizeEmail(cur.email)) {
    const dup = await query("SELECT id FROM users WHERE lower(email)=lower($1) AND id<>$2", [normalizedEmail, id]);
    if (dup.rows[0]) throw conflict("Email sudah digunakan.");
  }
  let hashed = cur.password;
  if (password) {
    if (String(password).length < 8) throw badRequest("Kata sandi minimal 8 karakter.");
    hashed = await bcrypt.hash(String(password), 10);
  }
  const nextRole = role || cur.role;
  const { rows: updated } = await query(
    `UPDATE users SET name=$1, email=$2, role=$3, password=$4 WHERE id=$5
     RETURNING id,name,email,role,is_active,last_login_at,created_at`,
    [name ? String(name).trim() : cur.name, normalizedEmail, nextRole, hashed, id],
  );
  await logActivity({ userId: req.user.id, action: `Memperbarui akun pengguna: ${updated.rows[0].email}`, module: "Manajemen Pengguna" });
  res.json({ success: true, message: "Akun pengguna berhasil diperbarui.", data: { user: updated.rows[0] } });
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rows } = await query("SELECT id,name,email,is_active FROM users WHERE id=$1", [id]);
  if (!rows[0]) throw notFound("Pengguna tidak ditemukan.");
  const next = typeof req.body?.isActive === 'boolean' ? req.body.isActive : !rows[0].is_active;
  const upd = await query("UPDATE users SET is_active=$1 WHERE id=$2 RETURNING id,name,email,role,is_active", [next, id]);
  await logActivity({ userId: req.user.id, action: `${next ? 'Mengaktifkan' : 'Menonaktifkan'} akun ${rows[0].email}`, module: "Manajemen Pengguna" });
  res.json({ success: true, message: `Akun berhasil ${next ? 'diaktifkan' : 'dinonaktifkan'}.`, data: { user: upd.rows[0] } });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (id === req.user.id) throw badRequest("Anda tidak dapat menghapus akun Anda sendiri.");
  const { rows } = await query("SELECT id,email FROM users WHERE id=$1", [id]);
  if (!rows[0]) throw notFound("Pengguna tidak ditemukan.");
  await query("DELETE FROM users WHERE id=$1", [id]);
  await logActivity({ userId: req.user.id, action: `Menghapus akun pengguna: ${rows[0].email}`, module: "Manajemen Pengguna" });
  res.json({ success: true, message: "Akun pengguna berhasil dihapus." });
});

// Permissions matrix
export const getPermissions = asyncHandler(async (_req, res) => {
  const { rows } = await query("SELECT * FROM role_permissions ORDER BY role, module");
  res.json({ success: true, data: { permissions: rows } });
});

export const updatePermissions = asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.permissions) ? req.body.permissions : null;
  if (!items) throw badRequest("Payload permissions (array) wajib diisi.");
  const c = await getClient();
  try {
    await c.query("BEGIN");
    for (const item of items) {
      if (!item.role || !item.module) continue;
      await c.query(
        `INSERT INTO role_permissions (role, module, can_view, can_create, can_update, can_delete)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (role, module) DO UPDATE SET
           can_view=EXCLUDED.can_view, can_create=EXCLUDED.can_create,
           can_update=EXCLUDED.can_update, can_delete=EXCLUDED.can_delete`,
        [item.role, item.module, !!item.can_view, !!item.can_create, !!item.can_update, !!item.can_delete],
      );
    }
    await c.query("COMMIT");
  } catch (e) { await c.query("ROLLBACK"); throw e; } finally { c.release(); }
  await logActivity({ userId: req.user.id, action: "Memperbarui matriks hak akses role", module: "Hak Akses" });
  const { rows } = await query("SELECT * FROM role_permissions ORDER BY role, module");
  res.json({ success: true, message: "Hak akses berhasil diperbarui.", data: { permissions: rows } });
});

// Settings
export const getSettings = asyncHandler(async (_req, res) => {
  const { rows } = await query("SELECT * FROM system_settings WHERE id = 1");
  res.json({ success: true, data: { settings: rows[0] || null } });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const curRes = await query("SELECT * FROM system_settings WHERE id = 1");
  const cur = curRes.rows[0] || {};
  const b = req.body || {};
  const { rows } = await query(
    `UPDATE system_settings SET
      clinic_name=$1, queue_prefix=$2, service_duration_mins=$3,
      enable_email_notif=$4, enable_wa_notif=$5,
      clinic_description=$6, logo_url=$7, app_version=$8, admin_email=$9,
      notification_template=$10, theme_mode=$11, language=$12
     WHERE id=1 RETURNING *`,
    [
      b.clinicName ?? cur.clinic_name,
      b.queuePrefix ?? cur.queue_prefix,
      b.serviceDurationMins ?? cur.service_duration_mins,
      b.enableEmailNotif ?? cur.enable_email_notif,
      b.enableWaNotif ?? cur.enable_wa_notif,
      b.clinicDescription ?? cur.clinic_description,
      b.logoUrl ?? cur.logo_url,
      b.appVersion ?? cur.app_version,
      b.adminEmail ?? cur.admin_email,
      b.notificationTemplate ?? cur.notification_template,
      b.themeMode ?? cur.theme_mode,
      b.language ?? cur.language,
    ],
  );
  await logActivity({ userId: req.user.id, action: "Memperbarui konfigurasi sistem", module: "Konfigurasi Sistem" });
  res.json({ success: true, message: "Konfigurasi sistem berhasil disimpan.", data: { settings: rows[0] } });
});

// Logs
export const getLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(200, Math.max(1, Number.parseInt(req.query.limit ?? "50", 10) || 50));
  const params = [limit];
  const conds = [];
  if (req.query.module) { params.push(String(req.query.module)); conds.push(`al.module = $${params.length}`); }
  if (req.query.status) { params.push(String(req.query.status)); conds.push(`al.status = $${params.length}`); }
  if (req.query.q) { params.push(`%${String(req.query.q).trim()}%`); conds.push(`(al.action ILIKE $${params.length} OR u.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT al.id, al.user_id, al.action, al.module, al.status, al.created_at,
            u.name AS user_name, u.email AS user_email, u.role AS user_role
     FROM activity_logs al
     LEFT JOIN users u ON u.id = al.user_id
     ${where}
     ORDER BY al.created_at DESC
     LIMIT $1`,
    params,
  );
  res.json({ success: true, data: { logs: rows } });
});

// Dashboard stats (admin / super admin)
export const getDashboardStats = asyncHandler(async (_req, res) => {
  const today = new Date().toISOString().slice(0,10);
  const [users, queues, doctors, patients, recentLogs, queuesByStatus] = await Promise.all([
    query(`SELECT role, is_active, COUNT(*)::int AS count FROM users GROUP BY role, is_active`),
    query(`SELECT status, COUNT(*)::int AS count FROM queues WHERE visit_date = $1 GROUP BY status`, [today]),
    query(`SELECT COUNT(*)::int AS total FROM doctors d JOIN users u ON u.id=d.user_id WHERE u.is_active=TRUE`),
    query(`SELECT COUNT(*)::int AS total FROM patients`),
    query(`SELECT al.id, al.action, al.module, al.status, al.created_at, u.name AS user_name, u.role AS user_role
           FROM activity_logs al LEFT JOIN users u ON u.id=al.user_id
           ORDER BY al.created_at DESC LIMIT 10`),
    query(`SELECT to_char(visit_date, 'YYYY-MM-DD') as date, COUNT(*)::int as total
           FROM queues WHERE visit_date >= CURRENT_DATE - INTERVAL '6 days'
           GROUP BY visit_date ORDER BY visit_date ASC`),
  ]);

  const roleCounts = { total: 0, active: 0, inactive: 0, admin: 0, doctor: 0, patient: 0, super_admin: 0 };
  for (const r of users.rows) {
    roleCounts.total += r.count;
    if (r.is_active) roleCounts.active += r.count; else roleCounts.inactive += r.count;
    if (roleCounts[r.role] !== undefined) roleCounts[r.role] += r.count;
  }

  const todayQueues = { total: 0, menunggu: 0, dipanggil: 0, diperiksa: 0, dilewati: 0, selesai: 0 };
  for (const r of queues.rows) { todayQueues.total += r.count; if (todayQueues[r.status] !== undefined) todayQueues[r.status] = r.count; }

  res.json({
    success: true,
    data: {
      users: roleCounts,
      todayQueues,
      totalDoctors: doctors.rows[0]?.total ?? 0,
      totalPatients: patients.rows[0]?.total ?? 0,
      recentLogs: recentLogs.rows,
      weeklyQueueTrend: queuesByStatus.rows,
    },
  });
});
