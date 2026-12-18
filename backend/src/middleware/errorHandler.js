import { isProduction } from "../config/env.js";

// Menangani permintaan ke endpoint yang belum terdaftar.
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
}

// Penanganan error terpusat agar respons API selalu konsisten (Subbab 6.4).
// Express mengenali middleware error dari jumlah parameter (4).
export function errorHandler(err, req, res, _next) {
  // Postgres unique violation / FK violation mapping
  let status = Number.isInteger(err.status) ? err.status : 500;
  let message = err.message || "Terjadi kesalahan pada server.";

  if (err?.code === "23505") {
    status = 409;
    message = "Data duplikat: nilai yang Anda masukkan sudah terdaftar.";
  } else if (err?.code === "23503") {
    status = 400;
    message = "Data terkait tidak valid atau masih digunakan oleh data lain.";
  } else if (err?.code === "22P02") {
    status = 400;
    message = "Format data tidak valid.";
  }

  if (status >= 500) {
    console.error("[qqclinic] Unhandled error:", err);
  }

  const payload = {
    success: false,
    message: status >= 500 && isProduction ? "Terjadi kesalahan pada server." : message,
  };
  if (err.details && !(status >= 500 && isProduction)) {
    payload.details = err.details;
  }

  res.status(status).json(payload);
}
