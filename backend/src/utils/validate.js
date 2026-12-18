import { badRequest } from "./httpError.js";

export function requireFields(body, fields) {
  const missing = fields.filter((f) => {
    const v = body?.[f];
    return v === undefined || v === null || String(v).trim() === "";
  });
  if (missing.length > 0) {
    throw badRequest(`Field wajib diisi: ${missing.join(", ")}`, { missing });
  }
}

export function isValidEmail(email) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email || "").trim());
}

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function parsePagination(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const limit = Math.min(
    maxLimit,
    Math.max(1, Number.parseInt(query.limit ?? String(defaultLimit), 10) || defaultLimit),
  );
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}
