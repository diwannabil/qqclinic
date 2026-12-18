import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getPublicQueueSummary = asyncHandler(async (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const [summaryRes, currentRes, lastCalledRes] = await Promise.all([
    query(
      `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status='menunggu')::int AS menunggu,
        COUNT(*) FILTER (WHERE status='dipanggil')::int AS dipanggil,
        COUNT(*) FILTER (WHERE status='diperiksa')::int AS diperiksa,
        COUNT(*) FILTER (WHERE status='dilewati')::int AS dilewati,
        COUNT(*) FILTER (WHERE status='selesai')::int AS selesai
      FROM queues WHERE visit_date = $1`,
      [today],
    ),
    query(
      `SELECT q.queue_number, q.status, ud.name AS doctor_name, d.specialty, d.room_name
       FROM queues q
       JOIN doctor_schedules s ON s.id = q.schedule_id
       JOIN doctors d ON d.id = s.doctor_id
       JOIN users ud ON ud.id = d.user_id
       WHERE q.visit_date = $1 AND q.status IN ('dipanggil','diperiksa')
       ORDER BY CASE q.status WHEN 'diperiksa' THEN 1 WHEN 'dipanggil' THEN 2 END, q.created_at DESC
       LIMIT 6`,
      [today],
    ),
    query(
      `SELECT queue_number FROM queues WHERE visit_date = $1 ORDER BY created_at DESC LIMIT 1`,
      [today],
    ),
  ]);

  res.json({
    success: true,
    data: {
      date: today,
      summary: summaryRes.rows[0] || { total: 0, menunggu: 0, dipanggil: 0, diperiksa: 0, dilewati: 0, selesai: 0 },
      current: currentRes.rows,
      lastNumber: lastCalledRes.rows[0]?.queue_number || null,
    },
  });
});
