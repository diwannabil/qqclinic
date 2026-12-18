import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Settings readable by all authenticated users (for clinic name etc) - limited fields
export const getPublicSettings = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT clinic_name, queue_prefix, service_duration_mins, clinic_description, app_version, theme_mode, language
     FROM system_settings WHERE id = 1`
  );
  res.json({ success: true, data: { settings: rows[0] || null } });
});

// Dashboard stats for admin role (not super_admin-only route) and doctor
export const getOperationalStats = asyncHandler(async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const role = req.user.role;

  if (role === "doctor") {
    const doctorId = req.user.doctorId;
    const [queues, recent] = await Promise.all([
      query(`SELECT q.status, COUNT(*)::int AS count
             FROM queues q JOIN doctor_schedules s ON s.id=q.schedule_id
             WHERE q.visit_date=$1 AND s.doctor_id=$2 GROUP BY q.status`, [today, doctorId]),
      query(`SELECT q.id, q.queue_number, q.status, up.name AS patient_name, q.visit_date
             FROM queues q
             JOIN patients p ON p.id=q.patient_id JOIN users up ON up.id=p.user_id
             JOIN doctor_schedules s ON s.id=q.schedule_id
             WHERE s.doctor_id=$1 AND q.visit_date=$2
             ORDER BY CASE q.status WHEN 'diperiksa' THEN 1 WHEN 'dipanggil' THEN 2 WHEN 'menunggu' THEN 3 WHEN 'dilewati' THEN 4 ELSE 5 END, q.queue_number ASC
             LIMIT 20`, [doctorId, today]),
    ]);
    const todayQueues = { total: 0, menunggu: 0, dipanggil: 0, diperiksa: 0, dilewati: 0, selesai: 0 };
    for (const r of queues.rows) { todayQueues.total += r.count; if (todayQueues[r.status] !== undefined) todayQueues[r.status] = r.count; }
    return res.json({ success: true, data: { todayQueues, todayList: recent.rows } });
  }

  // admin / super_admin operational dashboard
  const [queues, doctors, patients, schedulesToday, recentQueues] = await Promise.all([
    query(`SELECT status, COUNT(*)::int AS count FROM queues WHERE visit_date = $1 GROUP BY status`, [today]),
    query(`SELECT COUNT(*)::int AS total FROM doctors d JOIN users u ON u.id=d.user_id WHERE u.is_active=TRUE`),
    query(`SELECT COUNT(*)::int AS total FROM patients`),
    query(`SELECT s.id, s.start_time, s.end_time, s.quota, s.is_available, ud.name AS doctor_name, d.specialty, d.room_name,
                  (SELECT COUNT(*)::int FROM queues q WHERE q.schedule_id=s.id AND q.visit_date=$1) AS registered
           FROM doctor_schedules s
           JOIN doctors d ON d.id=s.doctor_id
           JOIN users ud ON ud.id=d.user_id
           WHERE s.day_of_week = EXTRACT(ISODOW FROM $1::date)
           ORDER BY s.start_time ASC`, [today]),
    query(`${""}
           SELECT q.id, q.queue_number, q.status, q.queue_type, q.visit_date,
                  up.name AS patient_name, ud.name AS doctor_name
           FROM queues q
           JOIN patients p ON p.id=q.patient_id JOIN users up ON up.id=p.user_id
           JOIN doctor_schedules s ON s.id=q.schedule_id
           JOIN doctors d ON d.id=s.doctor_id JOIN users ud ON ud.id=d.user_id
           WHERE q.visit_date=$1
           ORDER BY CASE q.status WHEN 'diperiksa' THEN 1 WHEN 'dipanggil' THEN 2 WHEN 'menunggu' THEN 3 WHEN 'dilewati' THEN 4 ELSE 5 END, q.queue_number ASC
           LIMIT 20`, [today]),
  ]);
  const todayQueues = { total: 0, menunggu: 0, dipanggil: 0, diperiksa: 0, dilewati: 0, selesai: 0 };
  for (const r of queues.rows) { todayQueues.total += r.count; if (todayQueues[r.status] !== undefined) todayQueues[r.status] = r.count; }
  res.json({
    success: true,
    data: {
      todayQueues,
      totalDoctors: doctors.rows[0]?.total ?? 0,
      totalPatients: patients.rows[0]?.total ?? 0,
      todaySchedules: schedulesToday.rows,
      recentQueues: recentQueues.rows,
    },
  });
});
