export const QUEUE_STATUS = {
  MENUNGGU: "menunggu",
  DIPANGGIL: "dipanggil",
  DIPERIKSA: "diperiksa",
  DILEWATI: "dilewati",
  SELESAI: "selesai",
};

export const ACTIVE_QUEUE_STATUSES = [
  QUEUE_STATUS.MENUNGGU,
  QUEUE_STATUS.DIPANGGIL,
  QUEUE_STATUS.DIPERIKSA,
  QUEUE_STATUS.DILEWATI,
];

export function formatQueueNumber(prefix, sequence) {
  const safePrefix = String(prefix || "A").trim().toUpperCase() || "A";
  const num = String(sequence).padStart(3, "0");
  return `${safePrefix}-${num}`;
}

export function parseSequence(queueNumber) {
  const match = String(queueNumber || "").match(/(\d+)$/);
  return match ? Number.parseInt(match[1], 10) : 0;
}

export function todayDateString() {
  // YYYY-MM-DD in local server time (clinic operational time).
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isoDayOfWeek(dateString) {
  // 1=Mon ... 7=Sun (ISO-8601), matching doctor_schedules.day_of_week.
  const d = new Date(`${dateString}T00:00:00`);
  const js = d.getDay(); // 0=Sun..6=Sat
  return js === 0 ? 7 : js;
}
