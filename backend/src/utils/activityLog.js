import { query } from "../config/db.js";

/**
 * Mencatat aktivitas penting ke tabel activity_logs (Subbab 7.2 Audit Trail).
 * Pemanggilan ini sengaja "best effort": kegagalan logging tidak menggagalkan
 * request utama, tapi tetap dicetak ke console untuk investigasi.
 */
export async function logActivity({ userId = null, action, module, status = "success" }) {
  try {
    await query(
      `INSERT INTO activity_logs (user_id, action, module, status)
       VALUES ($1, $2, $3, $4)`,
      [userId, action, module, status],
    );
  } catch (error) {
    console.error("[qqclinic] Gagal mencatat activity log:", error.message);
  }
}
