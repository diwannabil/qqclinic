import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { query, getClient } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, unauthorized, conflict } from "../utils/httpError.js";
import { requireFields, isValidEmail, normalizeEmail } from "../utils/validate.js";
import { logActivity } from "../utils/activityLog.js";

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  );
}

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: row.is_active,
    lastLoginAt: row.last_login_at,
    patientId: row.patient_id ?? null,
    doctorId: row.doctor_id ?? null,
  };
}

async function findUserById(id) {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.role, u.is_active, u.last_login_at,
            p.id AS patient_id, d.id AS doctor_id
     FROM users u
     LEFT JOIN patients p ON p.user_id = u.id
     LEFT JOIN doctors d ON d.user_id = u.id
     WHERE u.id = $1`,
    [id],
  );
  return rows[0] || null;
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, nik, phone, birthDate, gender, bloodType, address } = req.body || {};
  requireFields(req.body, ["name", "email", "password"]);
  if (!isValidEmail(email)) throw badRequest("Format email tidak valid.");
  if (String(password).length < 8) throw badRequest("Kata sandi minimal 8 karakter.");

  const normalizedEmail = normalizeEmail(email);
  const existing = await query("SELECT id FROM users WHERE lower(email) = lower($1)", [normalizedEmail]);
  if (existing.rows[0]) throw conflict("Email sudah terdaftar.");

  if (nik) {
    const nikStr = String(nik).trim();
    if (!/^\d{16}$/.test(nikStr)) throw badRequest("NIK harus 16 digit angka.");
    const nikExists = await query("SELECT id FROM patients WHERE nik = $1", [nikStr]);
    if (nikExists.rows[0]) throw conflict("NIK sudah terdaftar.");
  }

  const hashed = await bcrypt.hash(String(password), 10);
  const client = await getClient();
  try {
    await client.query("BEGIN");
    const userRes = await client.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, 'patient')
       RETURNING id, name, email, role, is_active, last_login_at`,
      [String(name).trim(), normalizedEmail, hashed],
    );
    const user = userRes.rows[0];

    const patientRes = await client.query(
      `INSERT INTO patients (user_id, nik, phone, birth_date, gender, blood_type, address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        user.id,
        nik ? String(nik).trim() : null,
        phone ? String(phone).trim() : null,
        birthDate || null,
        gender ? String(gender).trim().toUpperCase() : null,
        bloodType ? String(bloodType).trim().toUpperCase() : null,
        address ? String(address).trim() : null,
      ],
    );
    await client.query("COMMIT");

    const token = signToken(user);
    await logActivity({ userId: user.id, action: "Registrasi akun pasien baru", module: "Autentikasi", status: "success" });

    res.status(201).json({
      success: true,
      message: "Registrasi berhasil. Selamat datang di QQ Clinic.",
      data: {
        token,
        user: { ...publicUser(user), patientId: patientRes.rows[0].id },
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  requireFields(req.body, ["email", "password"]);
  const normalizedEmail = normalizeEmail(email);

  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.password, u.role, u.is_active, u.last_login_at,
            p.id AS patient_id, d.id AS doctor_id
     FROM users u
     LEFT JOIN patients p ON p.user_id = u.id
     LEFT JOIN doctors d ON d.user_id = u.id
     WHERE lower(u.email) = lower($1)`,
    [normalizedEmail],
  );
  const user = rows[0];
  // Pesan generik untuk mencegah user enumeration.
  const invalidMsg = "Email atau kata sandi salah.";
  if (!user) {
    await logActivity({ userId: null, action: `Percobaan login gagal untuk ${normalizedEmail}`, module: "Autentikasi", status: "failed" });
    throw unauthorized(invalidMsg);
  }

  const ok = await bcrypt.compare(String(password), user.password);
  if (!ok) {
    await logActivity({ userId: user.id, action: "Percobaan login dengan kata sandi salah", module: "Autentikasi", status: "failed" });
    throw unauthorized(invalidMsg);
  }
  if (!user.is_active) {
    throw unauthorized("Akun Anda nonaktif. Hubungi administrator klinik.");
  }

  await query("UPDATE users SET last_login_at = now() WHERE id = $1", [user.id]);
  const token = signToken(user);
  await logActivity({ userId: user.id, action: "Login ke sistem", module: "Autentikasi", status: "success" });

  res.json({
    success: true,
    message: "Login berhasil.",
    data: { token, user: publicUser({ ...user, last_login_at: new Date().toISOString() }) },
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await findUserById(req.user.id);
  if (!user) throw unauthorized("Akun tidak ditemukan.");
  res.json({ success: true, data: { user: publicUser(user) } });
});

export const logout = asyncHandler(async (req, res) => {
  await logActivity({ userId: req.user.id, action: "Logout dari sistem", module: "Autentikasi", status: "success" });
  res.json({ success: true, message: "Logout berhasil." });
});
