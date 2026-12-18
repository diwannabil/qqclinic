import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, notFound, conflict } from "../utils/httpError.js";
import { requireFields, isValidEmail, normalizeEmail } from "../utils/validate.js";
import { logActivity } from "../utils/activityLog.js";
import bcrypt from "bcryptjs";

const baseSelect = `
  SELECT p.id, p.user_id, u.name, u.email, u.is_active, u.last_login_at,
         p.nik, p.phone, p.birth_date, p.gender, p.blood_type, p.address, p.created_at
  FROM patients p
  JOIN users u ON u.id = p.user_id`;

export const listPatients = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const params = [];
  let where = "WHERE u.role = 'patient'";
  if (q && String(q).trim()) {
    params.push(`%${String(q).trim()}%`);
    where += ` AND (u.name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR p.nik ILIKE $${params.length} OR p.phone ILIKE $${params.length})`;
  }
  const { rows } = await query(`${baseSelect} ${where} ORDER BY p.created_at DESC`, params);
  res.json({ success: true, data: { patients: rows } });
});

export const getPatient = asyncHandler(async (req, res) => {
  const { rows } = await query(`${baseSelect} WHERE p.id = $1`, [req.params.id]);
  if (!rows[0]) throw notFound("Pasien tidak ditemukan.");
  res.json({ success: true, data: { patient: rows[0] } });
});

export const createPatient = asyncHandler(async (req, res) => {
  // Admin can register walk-in / create patient record.
  const { name, email, password, nik, phone, birthDate, gender, bloodType, address } = req.body || {};
  requireFields(req.body, ["name", "email", "password"]);
  if (!isValidEmail(email)) throw badRequest("Format email tidak valid.");
  if (String(password).length < 8) throw badRequest("Kata sandi minimal 8 karakter.");
  const normalizedEmail = normalizeEmail(email);
  const exists = await query("SELECT id FROM users WHERE lower(email)=lower($1)", [normalizedEmail]);
  if (exists.rows[0]) throw conflict("Email sudah terdaftar.");
  if (nik) {
    const nikStr = String(nik).trim();
    if (!/^\d{16}$/.test(nikStr)) throw badRequest("NIK harus 16 digit angka.");
    const nikExists = await query("SELECT id FROM patients WHERE nik=$1", [nikStr]);
    if (nikExists.rows[0]) throw conflict("NIK sudah terdaftar.");
  }
  const hashed = await bcrypt.hash(String(password), 10);
  const client = (await import("../config/db.js")).getClient ? await (await import("../config/db.js")).getClient() : null;
  // simpler: use transaction via getClient
  const { getClient } = await import("../config/db.js");
  const c = await getClient();
  try {
    await c.query("BEGIN");
    const u = await c.query(
      `INSERT INTO users (name,email,password,role) VALUES ($1,$2,$3,'patient')
       RETURNING id,name,email,role,is_active,last_login_at`,
      [String(name).trim(), normalizedEmail, hashed],
    );
    const p = await c.query(
      `INSERT INTO patients (user_id, nik, phone, birth_date, gender, blood_type, address)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [u.rows[0].id, nik?String(nik).trim():null, phone?String(phone).trim():null, birthDate||null,
       gender?String(gender).trim().toUpperCase():null, bloodType?String(bloodType).trim().toUpperCase():null,
       address?String(address).trim():null],
    );
    await c.query("COMMIT");
    await logActivity({ userId: req.user.id, action: `Menambahkan data pasien: ${name}`, module: "Manajemen Pasien" });
    res.status(201).json({ success: true, message: "Data pasien berhasil ditambahkan.", data: { patient: { ...p.rows[0], name: u.rows[0].name, email: u.rows[0].email } } });
  } catch (e) { await c.query("ROLLBACK"); throw e; } finally { c.release(); }
});

export const updatePatient = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await query(`${baseSelect} WHERE p.id = $1`, [id]);
  if (!existing.rows[0]) throw notFound("Pasien tidak ditemukan.");
  const cur = existing.rows[0];

  // Pasien hanya boleh update profil sendiri
  if (req.user.role === "patient" && req.user.patientId !== id) {
    throw (await import("../utils/httpError.js")).forbidden("Anda hanya dapat memperbarui profil sendiri.");
  }

  const { name, email, nik, phone, birthDate, gender, bloodType, address, isActive } = req.body || {};
  if (email && !isValidEmail(email)) throw badRequest("Format email tidak valid.");
  const normalizedEmail = email ? normalizeEmail(email) : cur.email;
  if (email && normalizeEmail(email) !== normalizeEmail(cur.email)) {
    const dup = await query("SELECT id FROM users WHERE lower(email)=lower($1) AND id <> $2", [normalizedEmail, cur.user_id]);
    if (dup.rows[0]) throw conflict("Email sudah digunakan akun lain.");
  }
  if (nik && String(nik).trim() !== (cur.nik || "")) {
    const nikStr = String(nik).trim();
    if (!/^\d{16}$/.test(nikStr)) throw badRequest("NIK harus 16 digit angka.");
    const dup = await query("SELECT id FROM patients WHERE nik=$1 AND id <> $2", [nikStr, id]);
    if (dup.rows[0]) throw conflict("NIK sudah terdaftar.");
  }

  const { getClient } = await import("../config/db.js");
  const c = await getClient();
  try {
    await c.query("BEGIN");
    await c.query(
      `UPDATE users SET name=$1, email=$2, is_active=COALESCE($3, is_active) WHERE id=$4`,
      [name ? String(name).trim() : cur.name, normalizedEmail, typeof isActive === 'boolean' ? isActive : null, cur.user_id],
    );
    await c.query(
      `UPDATE patients SET nik=$1, phone=$2, birth_date=$3, gender=$4, blood_type=$5, address=$6 WHERE id=$7`,
      [
        nik !== undefined ? (nik ? String(nik).trim() : null) : cur.nik,
        phone !== undefined ? (phone ? String(phone).trim() : null) : cur.phone,
        birthDate !== undefined ? (birthDate || null) : cur.birth_date,
        gender !== undefined ? (gender ? String(gender).trim().toUpperCase() : null) : cur.gender,
        bloodType !== undefined ? (bloodType ? String(bloodType).trim().toUpperCase() : null) : cur.blood_type,
        address !== undefined ? (address ? String(address).trim() : null) : cur.address,
        id,
      ],
    );
    await c.query("COMMIT");
  } catch (e) { await c.query("ROLLBACK"); throw e; } finally { c.release(); }

  await logActivity({ userId: req.user.id, action: `Memperbarui data pasien: ${cur.name}`, module: "Manajemen Pasien" });
  const { rows } = await query(`${baseSelect} WHERE p.id = $1`, [id]);
  res.json({ success: true, message: "Data pasien berhasil diperbarui.", data: { patient: rows[0] } });
});

export const deletePatient = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await query(`${baseSelect} WHERE p.id = $1`, [id]);
  if (!existing.rows[0]) throw notFound("Pasien tidak ditemukan.");
  // hapus user (cascade ke patients)
  await query("DELETE FROM users WHERE id = $1", [existing.rows[0].user_id]);
  await logActivity({ userId: req.user.id, action: `Menghapus data pasien: ${existing.rows[0].name}`, module: "Manajemen Pasien" });
  res.json({ success: true, message: "Data pasien berhasil dihapus." });
});
