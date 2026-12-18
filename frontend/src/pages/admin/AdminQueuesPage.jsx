import { useEffect, useMemo, useRef, useState } from "react";
import { api, formatDate, statusBadgeClass, statusLabel } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { PageHeader, LoadingBlock, EmptyState, ConfirmDialog, Modal, Spinner } from "../../components/ui.jsx";

function speakQueue(queue, { enabled = true } = {}) {
  if (!enabled) return;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const text = `Nomor antrean ${String(queue.queue_number || "").split("").join(" ")}, atas nama ${queue.patient_name || "pasien"}. Silakan menuju ruang pemeriksaan.`;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "id-ID";
  utter.rate = 0.95;
  utter.pitch = 1;
  utter.volume = 1;
  // try pick Indonesian voice
  const voices = window.speechSynthesis.getVoices?.() || [];
  const idVoice = voices.find((v) => (v.lang || "").toLowerCase().startsWith("id")) || voices.find((v) => /indones/i.test(v.name || ""));
  if (idVoice) utter.voice = idVoice;
  window.speechSynthesis.speak(utter);
}

export default function AdminQueuesPage() {
  const toast = useToast();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [queues, setQueues] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [confirm, setConfirm] = useState(null); // {type, queue}
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [patients, setPatients] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [walkIn, setWalkIn] = useState({ patientId: "", scheduleId: "", visitDate: today });
  const [walkInErrors, setWalkInErrors] = useState({});
  const [savingWalkIn, setSavingWalkIn] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const lastAnnouncedRef = useRef("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/queues/today?date=${encodeURIComponent(date)}`);
      setQueues(res.data.queues || []);
      setSummary(res.data.summary || {});
    } catch (e) {
      toast.error(e.message || "Gagal memuat antrean.");
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [date]); // eslint-disable-line

  // preload voices (some browsers load async)
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const handler = () => window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = handler;
    handler();
    return () => { if (window.speechSynthesis.onvoiceschanged === handler) window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  const loadWalkInOptions = async () => {
    try {
      const [pRes, sRes] = await Promise.all([api.get("/patients"), api.get("/schedules")]);
      setPatients(pRes.data.patients || []);
      setSchedules((sRes.data.schedules || []).filter((s) => s.is_available));
    } catch (e) { toast.error("Gagal memuat data pasien/jadwal."); }
  };

  const openWalkIn = () => { setWalkIn({ patientId: "", scheduleId: "", visitDate: date }); setWalkInErrors({}); setWalkInOpen(true); loadWalkInOptions(); };

  const filteredSchedules = useMemo(() => {
    if (!walkIn.visitDate) return schedules;
    const d = new Date(`${walkIn.visitDate}T00:00:00`);
    const dow = d.getDay() === 0 ? 7 : d.getDay();
    return schedules.filter((s) => Number(s.day_of_week) === dow);
  }, [schedules, walkIn.visitDate]);

  const announce = (queue) => {
    const key = `${queue.id}:${queue.queue_number}:${Date.now()}`;
    lastAnnouncedRef.current = key;
    speakQueue(queue, { enabled: soundOn });
  };

  const doAction = async (queue, type) => {
    setActionLoading(queue.id + type);
    try {
      if (type === "call") await api.patch(`/queues/${queue.id}/call`);
      else await api.patch(`/queues/${queue.id}/status`, { status: type });
      if (type === "call") {
        toast.success(`Antrean ${queue.queue_number} dipanggil.`);
        announce(queue);
      } else {
        toast.success(`Status antrean ${queue.queue_number} diperbarui.`);
      }
      await load();
    } catch (e) { toast.error(e.message); }
    finally { setActionLoading(""); setConfirm(null); }
  };

  const submitWalkIn = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!walkIn.patientId) errs.patientId = "Pasien wajib dipilih.";
    if (!walkIn.scheduleId) errs.scheduleId = "Jadwal wajib dipilih.";
    if (!walkIn.visitDate) errs.visitDate = "Tanggal wajib diisi.";
    setWalkInErrors(errs);
    if (Object.keys(errs).length) return;
    setSavingWalkIn(true);
    try {
      const res = await api.post("/queues", { ...walkIn, queueType: "walk_in" });
      toast.success(res.message || "Antrean walk-in berhasil dibuat.");
      setWalkInOpen(false);
      await load();
    } catch (e) { toast.error(e.message); }
    finally { setSavingWalkIn(false); }
  };

  const currentCalled = queues.find((q) => q.status === "dipanggil");
  const currentExam = queues.find((q) => q.status === "diperiksa");
  const nextWaiting = queues.find((q) => q.status === "menunggu");

  return (
    <div>
      <PageHeader
        kicker="Panel Admin"
        title="Kelola Antrean"
        description="Panggil pasien, pantau status pelayanan, dan kelola antrean walk-in dari satu layar."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={`btn ${soundOn ? "btn-secondary" : "btn-ghost border border-line"}`}
              onClick={() => setSoundOn((v) => !v)}
              title={soundOn ? "Suara pemanggilan aktif" : "Suara pemanggilan nonaktif"}
            >
              {soundOn ? "🔊 Suara Aktif" : "🔇 Suara Mati"}
            </button>
            <button className="btn btn-primary" onClick={openWalkIn}>+ Daftar Walk-in</button>
          </div>
        }
      />

      {/* Call panel */}
      <div className="mb-6 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <div className="card overflow-hidden border-brand-200">
          <div className="bg-gradient-to-r from-brand-700 to-brand-600 px-6 py-4 text-white">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-brand-100">Pemanggilan Antrean</p>
                <p className="text-xs text-brand-100/80">Panggil pasien berikutnya — suara pemanggilan akan keluar otomatis</p>
              </div>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/20">{formatDate(date)}</span>
            </div>
          </div>
          <div className="card-body">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Sedang Dipanggil</p>
                <p className="mt-2 text-4xl font-bold tracking-tight text-brand-700">{currentCalled?.queue_number || currentExam?.queue_number || "-"}</p>
                <p className="mt-2 text-sm font-medium text-ink">{(currentCalled || currentExam)?.patient_name || "Belum ada panggilan"}</p>
                <p className="text-xs text-ink-muted">{(currentCalled || currentExam)?.doctor_name || "Pilih antrean untuk dipanggil"}</p>
                {currentCalled && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button className="btn btn-primary btn-sm" disabled={!!actionLoading} onClick={() => doAction(currentCalled, "call")}>
                      {actionLoading === currentCalled.id + "call" && <Spinner className="size-3.5" />} Panggil Ulang
                    </button>
                    <button className="btn btn-secondary btn-sm" disabled={!!actionLoading} onClick={() => doAction(currentCalled, "diperiksa")}>Masuk Ruang</button>
                  </div>
                )}
                {currentExam && !currentCalled && (
                  <p className="mt-4 text-xs font-medium text-violet-700">Pasien sedang diperiksa dokter.</p>
                )}
              </div>

              <div className="rounded-2xl border border-line bg-slate-50/70 p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Antrean Berikutnya</p>
                <p className="mt-2 text-4xl font-bold tracking-tight text-ink">{nextWaiting?.queue_number || "-"}</p>
                <p className="mt-2 text-sm font-medium text-ink">{nextWaiting?.patient_name || "Tidak ada antrean menunggu"}</p>
                <p className="text-xs text-ink-muted">{nextWaiting?.doctor_name || "Semua antrean sudah ditangani"}</p>
                <div className="mt-4">
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={!nextWaiting || !!actionLoading}
                    onClick={() => nextWaiting && doAction(nextWaiting, "call")}
                  >
                    {nextWaiting && actionLoading === nextWaiting.id + "call" && <Spinner className="size-3.5" />}
                    🔊 Panggil Berikutnya
                  </button>
                </div>
              </div>
            </div>
            <p className="mt-4 text-xs text-ink-muted">
              Tip: pastikan volume perangkat aktif. Format suara: "Nomor antrean ..., atas nama ..., silakan menuju ruang pemeriksaan."
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-semibold text-ink">Ringkasan Hari Ini</h2>
                <p className="text-sm text-ink-muted">Pantau jumlah antrean per status.</p>
              </div>
              <div>
                <label className="sr-only" htmlFor="date">Tanggal</label>
                <input id="date" type="date" className="input-field !w-auto !py-2 text-sm" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["Total", summary.total, "bg-slate-50 text-slate-700 ring-slate-200"],
                ["Menunggu", summary.menunggu, "bg-amber-50 text-amber-700 ring-amber-200/60"],
                ["Dipanggil", summary.dipanggil, "bg-brand-50 text-brand-700 ring-brand-200/60"],
                ["Diperiksa", summary.diperiksa, "bg-violet-50 text-violet-700 ring-violet-200/60"],
                ["Dilewati", summary.dilewati, "bg-slate-100 text-slate-600 ring-slate-200/60"],
                ["Selesai", summary.selesai, "bg-emerald-50 text-emerald-700 ring-emerald-200/60"],
              ].map(([l, v, cls]) => (
                <div key={l} className={`rounded-2xl px-4 py-3 ring-1 ${cls}`}>
                  <p className="text-xs font-medium opacity-80">{l}</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{v ?? 0}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">Daftar Antrean</h2>
              <p className="text-sm text-ink-muted">Kelola status antrean pasien satu per satu.</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={load}>Refresh</button>
          </div>
          {loading ? <LoadingBlock /> : queues.length === 0 ? <EmptyState icon="queue" title="Belum ada antrean" description="Tidak ada antrean pada tanggal ini." action={<button className="btn btn-primary" onClick={openWalkIn}>+ Daftar Walk-in</button>} /> : (
            <div className="overflow-x-auto">
              <table className="table-base min-w-[980px]">
                <thead><tr><th>No. Antrean</th><th>Pasien</th><th>Dokter</th><th>Jadwal</th><th>Tipe</th><th>Status</th><th>Aksi</th></tr></thead>
                <tbody>
                  {queues.map((q) => (
                    <tr key={q.id} className={q.status === "dipanggil" ? "bg-brand-50/40" : ""}>
                      <td><span className="inline-flex items-center rounded-lg bg-brand-50 px-2.5 py-1 font-semibold text-brand-700">{q.queue_number}</span></td>
                      <td><div className="font-medium text-ink">{q.patient_name}</div><div className="text-xs text-ink-muted">{q.patient_phone || "-"}</div></td>
                      <td className="text-ink-muted">{q.doctor_name}</td>
                      <td className="text-xs text-ink-muted">{formatDate(q.visit_date)}</td>
                      <td><span className="text-ink-muted">{q.queue_type === "walk_in" ? "Walk-in" : "Online"}</span></td>
                      <td><span className={`badge ${statusBadgeClass(q.status)}`}>{statusLabel(q.status)}</span></td>
                      <td>
                        <div className="flex flex-wrap gap-2">
                          {(q.status === "menunggu" || q.status === "dilewati") && (
                            <button className="btn btn-primary btn-sm" disabled={!!actionLoading} onClick={() => doAction(q, "call")}>
                              {actionLoading === q.id + "call" ? <Spinner className="size-3.5" /> : null} Panggil
                            </button>
                          )}
                          {q.status === "dipanggil" && (
                            <>
                              <button className="btn btn-secondary btn-sm" disabled={!!actionLoading} onClick={() => doAction(q, "call")}>Panggil Ulang</button>
                              <button className="btn btn-primary btn-sm" disabled={!!actionLoading} onClick={() => doAction(q, "diperiksa")}>Masuk Ruang</button>
                              <button className="btn btn-sm bg-amber-50 text-amber-700 hover:bg-amber-100 ring-1 ring-amber-200/60" disabled={!!actionLoading} onClick={() => setConfirm({ type: "dilewati", queue: q })}>Lewati</button>
                            </>
                          )}
                          {q.status === "diperiksa" && <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700"><span className="size-1.5 rounded-full bg-violet-500 animate-pulse"></span>Sedang diperiksa dokter</span>}
                          {q.status === "selesai" && <span className="text-xs font-medium text-emerald-700">Selesai</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!confirm}
        title="Lewati Antrean"
        message={confirm ? `Anda yakin ingin melewati antrean ${confirm.queue.queue_number} (${confirm.queue.patient_name})? Pasien dapat dipanggil kembali nanti.` : ""}
        confirmLabel="Ya, Lewati"
        tone="danger"
        loading={!!actionLoading}
        onClose={() => setConfirm(null)}
        onConfirm={() => doAction(confirm.queue, confirm.type)}
      />

      <Modal open={walkInOpen} title="Pendaftaran Antrean Walk-in" onClose={() => setWalkInOpen(false)}
        footer={<><button className="btn btn-secondary" onClick={() => setWalkInOpen(false)} disabled={savingWalkIn}>Batal</button><button className="btn btn-primary" onClick={submitWalkIn} disabled={savingWalkIn}>{savingWalkIn && <Spinner className="size-4"/>} Simpan Antrean</button></>}>
        <form className="space-y-4" onSubmit={submitWalkIn}>
          <p className="text-sm text-ink-muted">Daftarkan pasien yang datang langsung ke klinik.</p>
          <div>
            <label className="form-label">Tanggal Kunjungan <span className="text-red-500">*</span></label>
            <input type="date" className="input-field" value={walkIn.visitDate} onChange={(e) => setWalkIn((p) => ({...p, visitDate: e.target.value, scheduleId: ""}))} />
            {walkInErrors.visitDate && <p className="form-error">{walkInErrors.visitDate}</p>}
          </div>
          <div>
            <label className="form-label">Pasien <span className="text-red-500">*</span></label>
            <select className="input-field" value={walkIn.patientId} onChange={(e) => setWalkIn((p) => ({...p, patientId: e.target.value}))}>
              <option value="">Pilih pasien</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.name} - {p.nik || p.email}</option>)}
            </select>
            {walkInErrors.patientId && <p className="form-error">{walkInErrors.patientId}</p>}
          </div>
          <div>
            <label className="form-label">Jadwal Dokter <span className="text-red-500">*</span></label>
            <select className="input-field" value={walkIn.scheduleId} onChange={(e) => setWalkIn((p) => ({...p, scheduleId: e.target.value}))}>
              <option value="">Pilih jadwal</option>
              {filteredSchedules.map((s) => <option key={s.id} value={s.id}>{s.doctor_name} ({s.specialty || "Umum"}) {String(s.start_time).slice(0,5)}-{String(s.end_time).slice(0,5)}</option>)}
            </select>
            {walkInErrors.scheduleId && <p className="form-error">{walkInErrors.scheduleId}</p>}
            {walkIn.visitDate && filteredSchedules.length === 0 && <p className="form-hint text-amber-700">Tidak ada jadwal tersedia untuk tanggal ini.</p>}
          </div>
        </form>
      </Modal>
    </div>
  );
}
