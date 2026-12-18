import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, notFound, conflict } from "../utils/httpError.js";
import { requireFields } from "../utils/validate.js";
import { logActivity } from "../utils/activityLog.js";

const baseSelect = `
  SELECT s.id, s.doctor_id, u.name AS doctor_name, d.specialty, d.room_name,
         s.day_of_week, s.start_time, s.end_time, s.quota, s.is_available, s.created_at
  FROM doctor_schedules s
  JOIN doctors d ON d.id = s.doctor_id
  JOIN users u ON u.id = d.user_id`;

function normalizeTime(t) {
  // accept HH:MM or HH:MM:SS
  const m = String(t || "").trim().match(/^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
  if (!m) return null;
  return `${m[1].padStart(2,'0')}:${m[2]}:${m[3] || '00'}`;
}

function toMinutes(hms) {
  const [h,m] = String(hms).split(":").map(Number);
  return h * 60 + m;
}

async function assertNoOverlap({ doctorId, dayOfWeek, startTime, endTime, excludeId = null }) {
  const params = [doctorId, dayOfWeek, startTime, endTime];
  let sql = `
    SELECT id, start_time, end_time FROM doctor_schedules
    WHERE doctor_id = $1 AND day_of_week = $2
      AND NOT ($4 <= start_time OR $3 >= end_time)`;
  if (excludeId) { params.push(excludeId); sql += ` AND id <> $5`; }
  const { rows } = await query(sql, params);
  if (rows.length > 0) {
    throw conflict("Jadwal bentrok dengan sesi lain dokter pada hari dan jam yang sama.");
  }
}

export const listSchedules = asyncHandler(async (req, res) => {
  const { doctorId, dayOfWeek } = req.query;
  const params = [];
  const conds = [];
  if (doctorId) { params.push(doctorId); conds.push(`s.doctor_id = $${params.length}`); }
  if (dayOfWeek) { params.push(Number(dayOfWeek)); conds.push(`s.day_of_week = $${params.length}`); }
  const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
  const { rows } = await query(`${baseSelect} ${where} ORDER BY s.day_of_week ASC, s.start_time ASC`, params);
  res.json({ success: true, data: { schedules: rows } });
});

export const getSchedule = asyncHandler(async (req, res) => {
  const { rows } = await query(`${baseSelect} WHERE s.id = $1`, [req.params.id]);
  if (!rows[0]) throw notFound("Jadwal tidak ditemukan.");
  res.json({ success: true, data: { schedule: rows[0] } });
});

export const createSchedule = asyncHandler(async (req, res) => {
  const { doctorId, dayOfWeek, startTime, endTime, quota, isAvailable } = req.body || {};
  requireFields(req.body, ["doctorId", "dayOfWeek", "startTime", "endTime", "quota"]);

  const doctor = await query("SELECT id FROM doctors WHERE id = $1", [doctorId]);
  if (!doctor.rows[0]) throw badRequest("Dokter tidak ditemukan.");

  const dow = Number(dayOfWeek);
  if (!Number.isInteger(dow) || dow < 1 || dow > 7) throw badRequest("dayOfWeek harus 1 (Senin) sampai 7 (Minggu).");
  const st = normalizeTime(startTime);
  const et = normalizeTime(endTime);
  if (!st || !et) throw badRequest("Format jam tidak valid. Gunakan HH:MM.");
  if (toMinutes(st) >= toMinutes(et)) throw badRequest("Jam mulai harus lebih awal dari jam selesai.");
  const q = Number(quota);
  if (!Number.isInteger(q) || q <= 0) throw badRequest("Kuota harus bilangan bulat lebih dari 0.");

  await assertNoOverlap({ doctorId, dayOfWeek: dow, startTime: st, endTime: et });

  const { rows } = await query(
    `INSERT INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time, quota, is_available)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [doctorId, dow, st, et, q, isAvailable !== false],
  );
  await logActivity({ userId: req.user.id, action: `Menambah jadwal praktik dokter (${doctorId}) hari ${dow}`, module: "Jadwal Praktik" });
  res.status(201).json({ success: true, message: "Jadwal praktik berhasil ditambahkan.", data: { schedule: rows[0] } });
});

export const updateSchedule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const curRes = await query("SELECT * FROM doctor_schedules WHERE id = $1", [id]);
  if (!curRes.rows[0]) throw notFound("Jadwal tidak ditemukan.");
  const cur = curRes.rows[0];

  const doctorId = req.body.doctorId || cur.doctor_id;
  const dow = req.body.dayOfWeek !== undefined ? Number(req.body.dayOfWeek) : cur.day_of_week;
  const st = req.body.startTime ? normalizeTime(req.body.startTime) : cur.start_time;
  const et = req.body.endTime ? normalizeTime(req.body.endTime) : cur.end_time;
  const quota = req.body.quota !== undefined ? Number(req.body.quota) : cur.quota;
  const isAvailable = req.body.isAvailable !== undefined ? Boolean(req.body.isAvailable) : cur.is_available;

  if (req.body.doctorId && req.body.doctorId !== cur.doctor_id) {
    const doctor = await query("SELECT id FROM doctors WHERE id=$1", [doctorId]);
    if (!doctor.rows[0]) throw badRequest("Dokter tidak ditemukan.");
  }
  if (!Number.isInteger(dow) || dow < 1 || dow > 7) throw badRequest("dayOfWeek harus 1-7.");
  if (!st || !et || toMinutes(st) >= toMinutes(et)) throw badRequest("Rentang jam tidak valid.");
  if (!Number.isInteger(quota) || quota <= 0) throw badRequest("Kuota harus bilangan bulat lebih dari 0.");

  await assertNoOverlap({ doctorId, dayOfWeek: dow, startTime: st, endTime: et, excludeId: id });

  const { rows } = await query(
    `UPDATE doctor_schedules
     SET doctor_id=$1, day_of_week=$2, start_time=$3, end_time=$4, quota=$5, is_available=$6
     WHERE id=$7 RETURNING *`,
    [doctorId, dow, st, et, quota, isAvailable, id],
  );
  await logActivity({ userId: req.user.id, action: `Memperbarui jadwal praktik ${id}`, module: "Jadwal Praktik" });
  res.json({ success: true, message: "Jadwal praktik berhasil diperbarui.", data: { schedule: rows[0] } });
});

export const deleteSchedule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const cur = await query("SELECT id FROM doctor_schedules WHERE id=$1", [id]);
  if (!cur.rows[0]) throw notFound("Jadwal tidak ditemukan.");
  await query("DELETE FROM doctor_schedules WHERE id=$1", [id]);
  await logActivity({ userId: req.user.id, action: `Menghapus jadwal praktik ${id}`, module: "Jadwal Praktik" });
  res.json({ success: true, message: "Jadwal praktik berhasil dihapus." });
});
