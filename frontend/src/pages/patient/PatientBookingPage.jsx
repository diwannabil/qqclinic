import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, dayName, formatTime } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { PageHeader, LoadingBlock, Spinner } from "../../components/ui.jsx";

function isoDow(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  const js = d.getDay();
  return js === 0 ? 7 : js;
}

export default function PatientBookingPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ visitDate: today, scheduleId: "" });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/schedules");
        setSchedules((res.data.schedules || []).filter((s) => s.is_available));
      } catch (e) {
        toast.error("Gagal memuat jadwal.");
      } finally { setLoading(false); }
    })();
  }, []); // eslint-disable-line

  const selectedDow = useMemo(() => form.visitDate ? isoDow(form.visitDate) : null, [form.visitDate]);
  const availableSchedules = useMemo(() => schedules.filter((s) => !selectedDow || Number(s.day_of_week) === selectedDow), [schedules, selectedDow]);
  const selectedSchedule = schedules.find((s) => s.id === form.scheduleId);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => {
      const next = { ...p, [name]: value };
      if (name === "visitDate") next.scheduleId = ""; // reset when date changes
      return next;
    });
    setErrors((p) => ({ ...p, [name]: "" }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.visitDate) next.visitDate = "Tanggal kunjungan wajib dipilih.";
    if (!form.scheduleId) next.scheduleId = "Pilih jadwal dokter.";
    if (form.visitDate < today) next.visitDate = "Tanggal kunjungan tidak boleh di masa lalu.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const res = await api.post("/queues", { scheduleId: form.scheduleId, visitDate: form.visitDate });
      toast.success(res.message || "Antrean berhasil dibuat.");
      navigate("/pasien/status-antrean");
    } catch (err) {
      toast.error(err.message || "Gagal mendaftar antrean.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader kicker="Portal Pasien" title="Pendaftaran Antrean" description="Pilih tanggal kunjungan dan jadwal dokter untuk mendapatkan nomor antrean." />
      <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <div className="card">
          <div className="card-body">
            {loading ? <LoadingBlock /> : (
              <form onSubmit={submit} className="space-y-5">
                <div className="soft-panel">
                  <p className="text-sm font-medium text-ink">Langkah 1 — Pilih tanggal</p>
                  <p className="mt-1 text-xs text-ink-muted">Tanggal menentukan jadwal dokter yang tersedia.</p>
                  <div className="mt-4">
                    <label className="form-label" htmlFor="visitDate">Tanggal Kunjungan <span className="text-red-500">*</span></label>
                    <input id="visitDate" name="visitDate" type="date" min={today} className="input-field sm:max-w-xs" value={form.visitDate} onChange={onChange} />
                    {errors.visitDate && <p className="form-error">{errors.visitDate}</p>}
                    {form.visitDate && <p className="form-hint">Hari: <span className="font-medium text-ink">{dayName(selectedDow)}</span></p>}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-ink">Langkah 2 — Pilih jadwal dokter</p>
                  <p className="mt-1 text-xs text-ink-muted">Hanya jadwal yang tersedia pada hari terpilih yang ditampilkan.</p>
                  <div className="mt-4">
                    <label className="form-label" htmlFor="scheduleId">Jadwal Dokter <span className="text-red-500">*</span></label>
                    <select id="scheduleId" name="scheduleId" className="input-field" value={form.scheduleId} onChange={onChange}>
                      <option value="">Pilih jadwal tersedia</option>
                      {availableSchedules.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.doctor_name} - {s.specialty || "Umum"} ({formatTime(s.start_time)}-{formatTime(s.end_time)})
                        </option>
                      ))}
                    </select>
                    {errors.scheduleId && <p className="form-error">{errors.scheduleId}</p>}
                    {form.visitDate && availableSchedules.length === 0 && (
                      <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200/60">
                        Tidak ada jadwal tersedia untuk hari {dayName(selectedDow)}. Silakan pilih tanggal lain.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl bg-brand-50/70 p-4 text-sm text-brand-800 ring-1 ring-brand-100">
                  <span className="font-medium">Info:</span> Nomor antrean akan dibuat otomatis oleh sistem setelah pendaftaran berhasil.
                </div>

                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                  <button type="button" className="btn btn-secondary" onClick={() => navigate("/pasien")}>Batal</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting && <Spinner className="size-4" />} {submitting ? "Mendaftarkan..." : "Ambil Nomor Antrean"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        <div className="card h-fit">
          <div className="card-body">
            <h2 className="text-base font-semibold text-ink">Ringkasan Pilihan</h2>
            <p className="mt-1 text-sm text-ink-muted">Pastikan jadwal sudah sesuai sebelum konfirmasi.</p>
            <div className="mt-5 space-y-0 text-sm">
              {[
                ["Tanggal", form.visitDate || "-"],
                ["Hari", form.visitDate ? dayName(selectedDow) : "-"],
                ["Dokter", selectedSchedule?.doctor_name || "-"],
                ["Spesialisasi", selectedSchedule?.specialty || "-"],
                ["Jam Praktik", selectedSchedule ? `${formatTime(selectedSchedule.start_time)} - ${formatTime(selectedSchedule.end_time)}` : "-"],
                ["Ruang", selectedSchedule?.room_name || "-"],
              ].map(([k, v], i, arr) => (
                <div key={k} className={`flex justify-between gap-4 py-3 ${i < arr.length - 1 ? "border-b border-line" : ""}`}>
                  <span className="text-ink-muted">{k}</span>
                  <span className="font-medium text-ink text-right">{v}</span>
                </div>
              ))}
            </div>
            {selectedSchedule && (
              <div className="mt-5 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200/60">
                Jadwal siap didaftarkan.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
