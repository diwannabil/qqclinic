import { query, getClient } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, notFound, forbidden, conflict } from "../utils/httpError.js";
import { requireFields } from "../utils/validate.js";
import { logActivity } from "../utils/activityLog.js";

const detailSelect = `
  SELECT mr.id, mr.queue_id, mr.doctor_id, mr.vital_signs, mr.complaints,
         mr.physical_exam, mr.diagnosis, mr.prescription, mr.notes, mr.created_at,
         q.queue_number, q.visit_date, q.status AS queue_status,
         p.id AS patient_id, up.name AS patient_name, p.nik, p.gender, p.birth_date, p.blood_type,
         ud.name AS doctor_name, d.specialty
  FROM medical_records mr
  JOIN queues q ON q.id = mr.queue_id
  JOIN patients p ON p.id = q.patient_id
  JOIN users up ON up.id = p.user_id
  JOIN doctors d ON d.id = mr.doctor_id
  JOIN users ud ON ud.id = d.user_id`;

export const getByPatient = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  // access control
  if (req.user.role === "patient" && req.user.patientId !== patientId) {
    throw forbidden("Anda hanya dapat melihat rekam medis Anda sendiri.");
  }
  const { rows } = await query(`${detailSelect} WHERE p.id = $1 ORDER BY mr.created_at DESC`, [patientId]);
  res.json({ success: true, data: { records: rows } });
});

export const getById = asyncHandler(async (req, res) => {
  const { rows } = await query(`${detailSelect} WHERE mr.id = $1`, [req.params.id]);
  if (!rows[0]) throw notFound("Rekam medis tidak ditemukan.");
  const rec = rows[0];
  if (req.user.role === "patient" && rec.patient_id !== req.user.patientId) {
    throw forbidden("Anda tidak memiliki akses ke rekam medis ini.");
  }
  if (req.user.role === "doctor") {
    // dokter boleh melihat (untuk rujukan) - batasi? spec says dokter role akses; allow.
  }
  res.json({ success: true, data: { record: rec } });
});

export const listRecords = asyncHandler(async (req, res) => {
  // admin/super_admin bisa lihat semua, dokter bisa lihat miliknya
  const params = [];
  const conds = [];
  if (req.user.role === "doctor") {
    params.push(req.user.doctorId);
    conds.push(`mr.doctor_id = $${params.length}`);
  }
  if (req.query.patientId) { params.push(req.query.patientId); conds.push(`p.id = $${params.length}`); }
  const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
  const { rows } = await query(`${detailSelect} ${where} ORDER BY mr.created_at DESC LIMIT 200`, params);
  res.json({ success: true, data: { records: rows } });
});

export const createRecord = asyncHandler(async (req, res) => {
  const { queueId, vitalSigns, complaints, physicalExam, diagnosis, prescription, notes } = req.body || {};
  requireFields(req.body, ["queueId"]);
  if (!req.user.doctorId) throw forbidden("Profil dokter tidak ditemukan untuk akun ini.");

  const c = await getClient();
  try {
    await c.query("BEGIN");

    const qRes = await c.query(
      `SELECT q.*, p.id AS patient_id, up.name AS patient_name, s.doctor_id AS schedule_doctor_id
       FROM queues q
       JOIN patients p ON p.id = q.patient_id
       JOIN users up ON up.id = p.user_id
       JOIN doctor_schedules s ON s.id = q.schedule_id
       WHERE q.id = $1 FOR UPDATE`,
      [queueId],
    );
    const q = qRes.rows[0];
    if (!q) throw notFound("Antrean tidak ditemukan.");
    if (q.schedule_doctor_id !== req.user.doctorId) {
      throw forbidden("Anda hanya dapat memeriksa antrean pada jadwal Anda sendiri.");
    }
    if (q.status === "selesai") throw conflict("Antrean ini sudah selesai diperiksa.");
    if (q.status === "menunggu") throw badRequest("Antrean harus dipanggil terlebih dahulu sebelum diperiksa.");

    const existing = await c.query("SELECT id FROM medical_records WHERE queue_id = $1", [queueId]);
    if (existing.rows[0]) throw conflict("Rekam medis untuk antrean ini sudah ada.");

    const vs = vitalSigns && typeof vitalSigns === "object" ? vitalSigns : {};
    const ins = await c.query(
      `INSERT INTO medical_records (queue_id, doctor_id, vital_signs, complaints, physical_exam, diagnosis, prescription, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [queueId, req.user.doctorId, JSON.stringify(vs), complaints || null, physicalExam || null, diagnosis || null, prescription || null, notes || null],
    );

    // otomatis ubah status antrean menjadi selesai (sesuai spesifikasi modul 4)
    await c.query("UPDATE queues SET status = 'selesai' WHERE id = $1", [queueId]);

    await c.query("COMMIT");

    await logActivity({ userId: req.user.id, action: `Menyimpan rekam medis antrean ${q.queue_number} (${q.patient_name})`, module: "Rekam Medis" });

    const { rows } = await query(`${detailSelect} WHERE mr.id = $1`, [ins.rows[0].id]);
    res.status(201).json({ success: true, message: "Rekam medis berhasil disimpan dan antrean diselesaikan.", data: { record: rows[0] } });
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
});
