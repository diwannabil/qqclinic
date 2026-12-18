import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { query } from "../config/db.js";
import { unauthorized, forbidden } from "../utils/httpError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function extractToken(req) {
  const header = req.headers.authorization || req.headers.Authorization;
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }
  return null;
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw unauthorized("Token autentikasi tidak ditemukan. Silakan login.");

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (error) {
    if (error?.name === "TokenExpiredError") {
      throw unauthorized("Sesi Anda telah berakhir. Silakan login kembali.");
    }
    throw unauthorized("Token autentikasi tidak valid.");
  }

  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.role, u.is_active,
            p.id AS patient_id, d.id AS doctor_id
     FROM users u
     LEFT JOIN patients p ON p.user_id = u.id
     LEFT JOIN doctors d ON d.user_id = u.id
     WHERE u.id = $1`,
    [payload.sub],
  );

  const user = rows[0];
  if (!user) throw unauthorized("Akun tidak ditemukan. Silakan login kembali.");
  if (!user.is_active) throw forbidden("Akun Anda nonaktif. Hubungi administrator.");

  req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.is_active,
    patientId: user.patient_id,
    doctorId: user.doctor_id,
  };
  next();
});

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized("Autentikasi diperlukan."));
    if (!allowedRoles.includes(req.user.role)) {
      return next(forbidden("Anda tidak memiliki izin untuk mengakses fitur ini."));
    }
    return next();
  };
}

export const optionalAuthenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const { rows } = await query(
      `SELECT id, name, email, role, is_active FROM users WHERE id = $1`,
      [payload.sub],
    );
    const user = rows[0];
    if (user && user.is_active) {
      req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    }
  } catch {
    // abaikan token invalid untuk endpoint publik opsional
  }
  next();
});
