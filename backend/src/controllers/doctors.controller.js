import bcrypt from "bcryptjs";
import { query, getClient } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, notFound, conflict } from "../utils/httpError.js";
import { requireFields, isValidEmail, normalizeEmail } from "../utils/validate.js";
import { logActivity } from "../utils/activityLog.js";

const baseSelect = `
  SELECT d.id, d.user_id, u.name, u.email, u.is_active, u.last_login_at,
         d.sip_number, d.specialty, d.room_name, d.phone, d.created_at
  FROM doctors d
  JOIN users u ON u.id = d.user_id`;

export const listDoctors = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const params = [];
  let where = "WHERE u.role = 'doctor'";
  if (q && String(q).trim()) {
    params.push(`%${String(q).trim()}%`);
    where += ` AND (u.name ILIKE $${params.length} OR d.specialty ILIKE $${params.length} OR d.sip_number ILIKE $${params.length})`;
  }
  const { rows } = await query(`${baseSelect} ${where} ORDER BY u.name ASC`, params);
  res.json({ success: true, data: { doctors: rows } });
});

export const getDoctor = asyncHandler(async (req, res) => {
  const { rows } = await query(`${baseSelect} WHERE d.id = $1`, [req.params.id]);
  if (!rows[0]) throw notFound("Dokter tidak ditemukan.");
  res.json({ success: true, data: { doctor: rows[0] } });
});

export const createDoctor = asyncHandler(async (req, res) => {
  const { name, email, password, sipNumber, specialty, roomName, phone } = req.body || {};
  requireFields(req.body, ["name", "email", "password", "sipNumber"]);
  if (!isValidEmail(email)) throw badRequest("Format email tidak valid.");
  if (String(password).length < 8) throw badRequest("Kata sandi minimal 8 karakter.");
  const normalizedEmail = normalizeEmail(email);

  const exists = await query("SELECT id FROM users WHERE lower(email)=lower($1)", [normalizedEmail]);
  if (exists.rows[0]) throw conflict("Email sudah terdaftar.");
  const sipExists = await query("SELECT id FROM doctors WHERE sip_number=$1", [String(sipNumber).trim()]);
  if (sipExists.rows[0]) throw conflict("Nomor SIP sudah terdaftar.");

  const hashed = await bcrypt.hash(String(password), 10);
  const c = await getClient();
  try {
    await c.query("BEGIN");
    const u = await c.query(
      `INSERT INTO users (name,email,password,role) VALUES ($1,$2,$3,'doctor')
       RETURNING id,name,email,role,is_active,last_login_at`,
      [String(name).trim(), normalizedEmail, hashed],
    );
    const d = await c.query(
      `INSERT INTO doctors (user_id, sip_number, specialty, room_name, phone)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [u.rows[0].id, String(sipNumber).trim(), specialty || null, roomName || null, phone || null],
    );
    await c.query("COMMIT");
    await logActivity({ userId: req.user.id, action: `Menambahkan data dokter: ${name}`, module: "Manajemen Dokter" });
    res.status(201).json({ success: true, message: "Data dokter berhasil ditambahkan.", data: { doctor: { ...d.rows[0], name: u.rows[0].name, email: u.rows[0].email } } });
  } catch (e) { await c.query("ROLLBACK"); throw e; } finally { c.release(); }
});

export const updateDoctor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await query(`${baseSelect} WHERE d.id = $1`, [id]);
  if (!existing.rows[0]) throw notFound("Dokter tidak ditemukan.");
  const cur = existing.rows[0];
  const { name, email, sipNumber, specialty, roomName, phone, isActive } = req.body || {};
  const normalizedEmail = email ? normalizeEmail(email) : cur.email;
  if (email && !isValidEmail(email)) throw badRequest("Format email tidak valid.");
  if (email && normalizedEmail !== normalizeEmail(cur.email)) {
    const dup = await query("SELECT id FROM users WHERE lower(email)=lower($1) AND id <> $2", [normalizedEmail, cur.user_id]);
    if (dup.rows[0]) throw conflict("Email sudah digunakan akun lain.");
  }
  if (sipNumber && String(sipNumber).trim() !== cur.sip_number) {
    const dup = await query("SELECT id FROM doctors WHERE sip_number=$1 AND id <> $2", [String(sipNumber).trim(), id]);
    if (dup.rows[0]) throw conflict("Nomor SIP sudah terdaftar.");
  }
  const c = await getClient();
  try {
    await c.query("BEGIN");
    await c.query(
      `UPDATE users SET name=$1, email=$2, is_active=COALESCE($3,is_active) WHERE id=$4`,
      [name ? String(name).trim() : cur.name, normalizedEmail, typeof isActive === "boolean" ? isActive : null, cur.user_id],
    );
    await c.query(
      `UPDATE doctors SET sip_number=$1, specialty=$2, room_name=$3, phone=$4 WHERE id=$5`,
      [
        sipNumber ? String(sipNumber).trim() : cur.sip_number,
        specialty !== undefined ? (specialty || null) : cur.specialty,
        roomName !== undefined ? (roomName || null) : cur.room_name,
        phone !== undefined ? (phone || null) : cur.phone,
        id,
      ],
    );
    await c.query("COMMIT");
  } catch (e) { await c.query("ROLLBACK"); throw e; } finally { c.release(); }
  await logActivity({ userId: req.user.id, action: `Memperbarui data dokter: ${cur.name}`, module: "Manajemen Dokter" });
  const { rows } = await query(`${baseSelect} WHERE d.id = $1`, [id]);
  res.json({ success: true, message: "Data dokter berhasil diperbarui.", data: { doctor: rows[0] } });
});

export const deleteDoctor = asyncHandler(async (req, res) => {
  const existing = await query(`${baseSelect} WHERE d.id = $1`, [req.params.id]);
  if (!existing.rows[0]) throw notFound("Dokter tidak ditemukan.");
  await query("DELETE FROM users WHERE id = $1", [existing.rows[0].user_id]);
  await logActivity({ userId: req.user.id, action: `Menghapus data dokter: ${existing.rows[0].name}`, module: "Manajemen Dokter" });
  res.json({ success: true, message: "Data dokter berhasil dihapus." });
});
