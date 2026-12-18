import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, formatDate } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { PageHeader, LoadingBlock, Spinner } from "../../components/ui.jsx";

export default function DoctorExamPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const queueId = window.location.pathname.split("/").pop();
  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ complaint: "", diagnosis: "", notes: "", prescription: "", systolic: "", diastolic: "", pulse: "", temp: "", weight: "", height: "" });
  const [errors, setErrors] = useState({});

  useEffect(() => { (async () => {
    try { const r = await api.get(`/queues/${queueId}`); setQueue(r.data.queue); }
    catch (e) { toast.error(e.message || "Gagal memuat antrean."); }
    finally { setLoading(false); }
  })(); }, [queueId]); // eslint-disable-line

  const onChange = (e) => { setForm((p) => ({ ...p, [e.target.name]: e.target.value })); setErrors((p) => ({ ...p, [e.target.name]: "" })); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.complaint.trim()) errs.complaint = "Keluhan wajib diisi.";
    if (!form.diagnosis.trim()) errs.diagnosis = "Diagnosis wajib diisi.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await api.post("/medical-records", {
        queueId,
        complaints: form.complaint,
        diagnosis: form.diagnosis,
        notes: form.notes || undefined,
        prescription: form.prescription || undefined,
        vitalSigns: {
          systolic: form.systolic || undefined,
          diastolic: form.diastolic || undefined,
          pulse: form.pulse || undefined,
          temp: form.temp || undefined,
          weight: form.weight || undefined,
          height: form.height || undefined,
        },
      });
      toast.success("Pemeriksaan disimpan dan antrean diselesaikan.");
      navigate("/dokter");
    } catch (e2) { toast.error(e2.message || "Gagal menyimpan pemeriksaan."); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader kicker="Panel Dokter" title="Pemeriksaan Pasien" description="Isi hasil pemeriksaan dengan lengkap sebelum menyelesaikan antrean." action={<button className="btn btn-secondary" onClick={() => navigate("/dokter")}>Kembali</button>} />
      {loading ? <LoadingBlock /> : !queue ? <div className="card"><div className="card-body text-sm text-ink-muted">Data antrean tidak ditemukan.</div></div> : (
        <div className="grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
          <div className="card h-fit">
            <div className="card-body">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Informasi Pasien</p>
              <div className="mt-4 flex items-center gap-4">
                <div className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-xl font-semibold text-brand-700 ring-1 ring-brand-100">{(queue.patient_name||"P").slice(0,1)}</div>
                <div>
                  <p className="text-lg font-semibold text-ink">{queue.patient_name}</p>
                  <p className="text-sm text-ink-muted">No. Antrean: <span className="font-semibold text-brand-700">{queue.queue_number}</span></p>
                </div>
              </div>
              <div className="mt-5 space-y-0 text-sm">
                {[["Tanggal", formatDate(queue.visit_date)], ["Dokter", queue.doctor_name], ["Spesialisasi", queue.specialty || "-"], ["Ruang", queue.room_name || "-"], ["Status", queue.status]].map(([k,v],i,arr)=>(
                  <div key={k} className={`flex justify-between gap-4 py-3 ${i < arr.length-1 ? "border-b border-line" : ""}`}>
                    <span className="text-ink-muted">{k}</span><span className="font-medium text-ink text-right">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <h2 className="text-base font-semibold text-ink">Form Pemeriksaan</h2>
              <p className="mt-1 text-sm text-ink-muted">Pastikan keluhan dan diagnosis terisi dengan benar.</p>
              <form onSubmit={submit} className="mt-5 space-y-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div><label className="form-label">Sistolik</label><input name="systolic" className="input-field" value={form.systolic} onChange={onChange} placeholder="mmHg" /></div>
                  <div><label className="form-label">Diastolik</label><input name="diastolic" className="input-field" value={form.diastolic} onChange={onChange} placeholder="mmHg" /></div>
                  <div><label className="form-label">Nadi</label><input name="pulse" className="input-field" value={form.pulse} onChange={onChange} placeholder="x/menit" /></div>
                  <div><label className="form-label">Suhu</label><input name="temp" className="input-field" value={form.temp} onChange={onChange} placeholder="°C" /></div>
                  <div><label className="form-label">Berat Badan</label><input name="weight" className="input-field" value={form.weight} onChange={onChange} placeholder="kg" /></div>
                  <div><label className="form-label">Tinggi Badan</label><input name="height" className="input-field" value={form.height} onChange={onChange} placeholder="cm" /></div>
                </div>
                <div>
                  <label className="form-label">Keluhan <span className="text-red-500">*</span></label>
                  <textarea name="complaint" className="input-field min-h-24" value={form.complaint} onChange={onChange} placeholder="Keluhan utama pasien" />
                  {errors.complaint && <p className="form-error">{errors.complaint}</p>}
                </div>
                <div>
                  <label className="form-label">Diagnosis <span className="text-red-500">*</span></label>
                  <input name="diagnosis" className="input-field" value={form.diagnosis} onChange={onChange} placeholder="Contoh: ISPA / J06.9" />
                  {errors.diagnosis && <p className="form-error">{errors.diagnosis}</p>}
                </div>
                <div>
                  <label className="form-label">Resep / Tindakan</label>
                  <textarea name="prescription" className="input-field min-h-24" value={form.prescription} onChange={onChange} placeholder="Resep obat atau tindakan" />
                </div>
                <div>
                  <label className="form-label">Catatan</label>
                  <textarea name="notes" className="input-field min-h-20" value={form.notes} onChange={onChange} placeholder="Catatan tambahan (opsional)" />
                </div>
                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                  <button type="button" className="btn btn-secondary" onClick={() => navigate("/dokter")}>Batal</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving && <Spinner className="size-4" />} {saving ? "Menyimpan..." : "Simpan & Selesaikan"}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
