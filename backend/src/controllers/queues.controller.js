import { query, getClient } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, notFound, forbidden, conflict } from "../utils/httpError.js";
import { requireFields } from "../utils/validate.js";
import { logActivity } from "../utils/activityLog.js";
import { formatQueueNumber, parseSequence, todayDateString, isoDayOfWeek, QUEUE_STATUS } from "../utils/queue.js";

const detailSelect = `
  SELECT q.id, q.queue_number, q.visit_date, q.queue_type, q.status, q.created_at,
         q.patient_id, p.nik, p.phone AS patient_phone, up.name AS patient_name,
         q.schedule_id, s.day_of_week, s.start_time, s.end_time, s.quota,
         d.id AS doctor_id, ud.name AS doctor_name, d.specialty, d.room_name
  FROM queues q
  JOIN patients p ON p.id = q.patient_id
  JOIN users up ON up.id = p.user_id
  JOIN doctor_schedules s ON s.id = q.schedule_id
  JOIN doctors d ON d.id = s.doctor_id
  JOIN users ud ON ud.id = d.user_id`;

async function getSettings(clientOrQuery) {
  const run = clientOrQuery.query ? clientOrQuery.query.bind(clientOrQuery) : query;
  const { rows } = await run("SELECT queue_prefix, service_duration_mins FROM system_settings WHERE id = 1");
  return rows[0] || { queue_prefix: "A", service_duration_mins: 15 };
}

export const createQueue = asyncHandler(async (req, res) => {
  const { scheduleId, visitDate, queueType } = req.body || {};
  requireFields(req.body, ["scheduleId", "visitDate"]);

  let patientId = req.body.patientId;
  if (req.user.role === "patient") {
    patientId = req.user.patientId;
  }
  if (!patientId) throw badRequest("patientId wajib diisi.");

  const date = String(visitDate).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw badRequest("Format visitDate tidak valid (YYYY-MM-DD).");

  // validasi tanggal tidak di masa lalu
  const today = todayDateString();
  if (date < today) throw badRequest("Tanggal kunjungan tidak boleh di masa lalu.");

  const c = await getClient();
  try {
    await c.query("BEGIN");

    // lock per schedule+date untuk mencegah nomor antrean duplikat
    await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`queue:${scheduleId}:${date}`]);

    const schedRes = await c.query(
      `SELECT s.*, d.id AS doctor_id, u.name AS doctor_name
       FROM doctor_schedules s
       JOIN doctors d ON d.id = s.doctor_id
       JOIN users u ON u.id = d.user_id
       WHERE s.id = $1`,
      [scheduleId],
    );
    const schedule = schedRes.rows[0];
    if (!schedule) throw notFound("Jadwal praktik tidak ditemukan.");
    if (!schedule.is_available) throw badRequest("Jadwal praktik ini sedang tidak tersedia.");

    const dow = isoDayOfWeek(date);
    if (Number(schedule.day_of_week) !== dow) {
      throw badRequest("Tanggal kunjungan tidak sesuai dengan hari praktik jadwal yang dipilih.");
    }

    const patientRes = await c.query(
      `SELECT p.id, u.name FROM patients p JOIN users u ON u.id = p.user_id WHERE p.id = $1`,
      [patientId],
    );
    if (!patientRes.rows[0]) throw notFound("Pasien tidak ditemukan.");

    // Cek kuota harian
    const countRes = await c.query(
      `SELECT COUNT(*)::int AS total FROM queues WHERE schedule_id = $1 AND visit_date = $2`,
      [scheduleId, date],
    );
    const total = countRes.rows[0].total;
    if (total >= schedule.quota) {
      throw badRequest("Kuota antrean untuk jadwal dan tanggal ini sudah penuh.");
    }

    // Cegah pasien mendaftar dua kali di jadwal/tanggal sama (kecuali sudah selesai/dilewati? better block active)
    const dupRes = await c.query(
      `SELECT id, queue_number, status FROM queues
       WHERE patient_id = $1 AND schedule_id = $2 AND visit_date = $3
         AND status IN ('menunggu','dipanggil','diperiksa')`,
      [patientId, scheduleId, date],
    );
    if (dupRes.rows[0]) {
      throw conflict(`Anda sudah memiliki antrean aktif (${dupRes.rows[0].queue_number}) untuk jadwal ini.`);
    }

    const settings = await getSettings(c);
    // generate next number
    const maxRes = await c.query(
      `SELECT queue_number FROM queues WHERE schedule_id = $1 AND visit_date = $2 ORDER BY created_at DESC LIMIT 50`,
      [scheduleId, date],
    );
    let maxSeq = 0;
    for (const row of maxRes.rows) maxSeq = Math.max(maxSeq, parseSequence(row.queue_number));
    // also consider total count fallback
    maxSeq = Math.max(maxSeq, total);
    const queueNumber = formatQueueNumber(settings.queue_prefix, maxSeq + 1);

    const qType = queueType === "walk_in" ? "walk_in" : "online";
    const insertRes = await c.query(
      `INSERT INTO queues (patient_id, schedule_id, queue_number, visit_date, queue_type, status)
       VALUES ($1,$2,$3,$4,$5,'menunggu') RETURNING *`,
      [patientId, scheduleId, queueNumber, date, qType],
    );

    await c.query("COMMIT");

    await logActivity({
      userId: req.user.id,
      action: `Pendaftaran antrean ${queueNumber} untuk pasien ${patientRes.rows[0].name} (${date})`,
      module: "Antrean",
    });

    const { rows } = await query(`${detailSelect} WHERE q.id = $1`, [insertRes.rows[0].id]);
    res.status(201).json({ success: true, message: `Antrean berhasil dibuat. Nomor Anda: ${queueNumber}`, data: { queue: rows[0] } });
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
});

export const getMyStatus = asyncHandler(async (req, res) => {
  if (!req.user.patientId) throw badRequest("Akun ini tidak memiliki profil pasien.");
  const { rows } = await query(
    `${detailSelect}
     WHERE q.patient_id = $1
     ORDER BY q.visit_date DESC,
       CASE q.status WHEN 'dipanggil' THEN 1 WHEN 'diperiksa' THEN 2 WHEN 'menunggu' THEN 3 WHEN 'dilewati' THEN 4 ELSE 5 END,
       q.created_at DESC
     LIMIT 20`,
    [req.user.patientId],
  );
  res.json({ success: true, data: { queues: rows } });
});

export const listTodayQueues = asyncHandler(async (req, res) => {
  const date = req.query.date ? String(req.query.date).slice(0,10) : todayDateString();
  const params = [date];
  const conds = ["q.visit_date = $1"];

  // dokter hanya lihat antrean jadwalnya sendiri
  if (req.user.role === "doctor") {
    if (!req.user.doctorId) throw forbidden("Profil dokter tidak ditemukan.");
    params.push(req.user.doctorId);
    conds.push(`d.id = $${params.length}`);
  }
  if (req.query.status) {
    params.push(String(req.query.status));
    conds.push(`q.status = $${params.length}`);
  }
  if (req.query.doctorId && req.user.role !== "doctor") {
    params.push(String(req.query.doctorId));
    conds.push(`d.id = $${params.length}`);
  }

  const { rows } = await query(
    `${detailSelect} WHERE ${conds.join(" AND ")}
     ORDER BY CASE q.status WHEN 'diperiksa' THEN 1 WHEN 'dipanggil' THEN 2 WHEN 'menunggu' THEN 3 WHEN 'dilewati' THEN 4 ELSE 5 END,
              q.queue_number ASC`,
    params,
  );

  // summary
  const summary = { total: rows.length, menunggu: 0, dipanggil: 0, diperiksa: 0, dilewati: 0, selesai: 0 };
  for (const r of rows) { if (summary[r.status] !== undefined) summary[r.status]++; }

  res.json({ success: true, data: { date, summary, queues: rows } });
});

export const listQueues = asyncHandler(async (req, res) => {
  // generic list with filters
  const params = [];
  const conds = [];
  if (req.query.date) { params.push(String(req.query.date).slice(0,10)); conds.push(`q.visit_date = $${params.length}`); }
  if (req.query.status) { params.push(String(req.query.status)); conds.push(`q.status = $${params.length}`); }
  if (req.query.patientId) { params.push(String(req.query.patientId)); conds.push(`q.patient_id = $${params.length}`); }
  if (req.user.role === "doctor") {
    params.push(req.user.doctorId);
    conds.push(`d.id = $${params.length}`);
  } else if (req.query.doctorId) {
    params.push(String(req.query.doctorId)); conds.push(`d.id = $${params.length}`);
  }
  const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
  const { rows } = await query(`${detailSelect} ${where} ORDER BY q.visit_date DESC, q.created_at DESC LIMIT 200`, params);
  res.json({ success: true, data: { queues: rows } });
});

export const getQueue = asyncHandler(async (req, res) => {
  const { rows } = await query(`${detailSelect} WHERE q.id = $1`, [req.params.id]);
  if (!rows[0]) throw notFound("Antrean tidak ditemukan.");
  const q = rows[0];
  if (req.user.role === "patient" && q.patient_id !== req.user.patientId) throw forbidden("Akses ditolak.");
  if (req.user.role === "doctor" && q.doctor_id !== req.user.doctorId) throw forbidden("Akses ditolak.");
  res.json({ success: true, data: { queue: q } });
});

export const callQueue = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rows } = await query(`${detailSelect} WHERE q.id = $1`, [id]);
  if (!rows[0]) throw notFound("Antrean tidak ditemukan.");
  const q = rows[0];
  if (![QUEUE_STATUS.MENUNGGU, QUEUE_STATUS.DILEWATI].includes(q.status)) {
    throw badRequest(`Antrean dengan status "${q.status}" tidak dapat dipanggil.`);
  }
  await query("UPDATE queues SET status = 'dipanggil' WHERE id = $1", [id]);
  await logActivity({ userId: req.user.id, action: `Memanggil antrean ${q.queue_number} (${q.patient_name})`, module: "Antrean" });
  const updated = await query(`${detailSelect} WHERE q.id = $1`, [id]);
  res.json({ success: true, message: `Antrean ${q.queue_number} dipanggil.`, data: { queue: updated.rows[0] } });
});

export const updateQueueStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  const allowed = ["menunggu", "dipanggil", "diperiksa", "dilewati", "selesai"];
  if (!allowed.includes(status)) throw badRequest(`Status tidak valid. Gunakan: ${allowed.join(", ")}`);

  const { rows } = await query(`${detailSelect} WHERE q.id = $1`, [id]);
  if (!rows[0]) throw notFound("Antrean tidak ditemukan.");
  const q = rows[0];

  // role guard
  if (req.user.role === "doctor") {
    if (q.doctor_id !== req.user.doctorId) throw forbidden("Anda tidak berwenang mengubah antrean ini.");
    if (!["diperiksa", "selesai", "dilewati"].includes(status)) {
      throw forbidden("Dokter hanya dapat mengubah status ke diperiksa/selesai/dilewati.");
    }
  }

  await query("UPDATE queues SET status = $1 WHERE id = $2", [status, id]);
  await logActivity({ userId: req.user.id, action: `Mengubah status antrean ${q.queue_number} menjadi ${status}`, module: "Antrean" });
  const updated = await query(`${detailSelect} WHERE q.id = $1`, [id]);
  res.json({ success: true, message: `Status antrean diperbarui menjadi ${status}.`, data: { queue: updated.rows[0] } });
});
