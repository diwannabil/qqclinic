import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate, statusBadgeClass, statusLabel } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { PageHeader, StatCard, LoadingBlock, EmptyState, Spinner } from "../../components/ui.jsx";

export default function DoctorDashboard() {
  const toast = useToast();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [queues, setQueues] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/queues/today?date=${encodeURIComponent(date)}`);
      setQueues(res.data.queues || []);
      setSummary(res.data.summary || {});
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [date]); // eslint-disable-line

  const setStatus = async (q, status) => {
    setActionLoading(q.id + status);
    try {
      await api.patch(`/queues/${q.id}/status`, { status });
      toast.success(`Status ${q.queue_number} diperbarui.`);
      load();
    } catch (e) { toast.error(e.message); }
    finally { setActionLoading(""); }
  };

  const current = queues.find((q) => q.status === "diperiksa") || queues.find((q) => q.status === "dipanggil");
  const waiting = queues.filter((q) => q.status === "menunggu" || q.status === "dilewati");

  return (
    <div>
      <PageHeader
        kicker="Panel Dokter"
        title="Antrean Pasien"
        description="Lihat antrean hari ini, mulai pemeriksaan, dan pantau pasien yang menunggu."
        action={<button className="btn btn-secondary" onClick={load}>Refresh</button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Antrean" value={summary.total ?? 0} hint={formatDate(date)} icon="queue" />
        <StatCard label="Menunggu" value={summary.menunggu ?? 0} hint="Belum dipanggil" tone="amber" icon="clock" />
        <StatCard label="Dipanggil/Diperiksa" value={(summary.dipanggil ?? 0) + (summary.diperiksa ?? 0)} hint="Perlu perhatian" tone="brand" icon="users" />
        <StatCard label="Selesai" value={summary.selesai ?? 0} hint="Pemeriksaan selesai" tone="green" icon="check" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
        <div className="card border-brand-200 overflow-hidden">
          <div className="bg-gradient-to-r from-brand-700 to-brand-600 px-6 py-4 text-white">
            <p className="text-sm font-medium text-brand-100">Pasien Saat Ini</p>
            <p className="text-xs text-brand-100/80">Fokus pada pasien yang sedang dipanggil/diperiksa</p>
          </div>
          <div className="card-body">
            {!current ? (
              <div className="py-6 text-center">
                <p className="text-sm font-medium text-ink">Belum ada pasien aktif</p>
                <p className="mt-1 text-sm text-ink-muted">Pasien yang dipanggil admin akan muncul di sini.</p>
              </div>
            ) : (
              <div>
                <p className="text-5xl font-bold tracking-tight text-brand-700">{current.queue_number}</p>
                <p className="mt-3 text-base font-semibold text-ink">{current.patient_name}</p>
                <p className="text-sm text-ink-muted">{current.specialty || "Umum"} • {current.room_name || "Ruang praktik"}</p>
                <div className="mt-4"><span className={`badge ${statusBadgeClass(current.status)}`}>{statusLabel(current.status)}</span></div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {current.status === "dipanggil" && (
                    <button className="btn btn-primary" disabled={!!actionLoading} onClick={() => setStatus(current, "diperiksa")}>
                      {actionLoading === current.id + "diperiksa" && <Spinner className="size-4" />} Mulai Periksa
                    </button>
                  )}
                  {current.status === "diperiksa" && (
                    <Link to={`/dokter/pemeriksaan/${current.id}`} className="btn btn-primary">Isi Pemeriksaan</Link>
                  )}
                </div>
              </div>
            )}

            <div className="mt-6 border-t border-line pt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Antrian berikutnya</p>
              <div className="mt-3 space-y-2">
                {waiting.slice(0, 4).map((q) => (
                  <div key={q.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-line">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-brand-700">{q.queue_number}</span>
                      <span className="text-sm text-ink">{q.patient_name}</span>
                    </div>
                    <span className={`badge ${statusBadgeClass(q.status)}`}>{statusLabel(q.status)}</span>
                  </div>
                ))}
                {waiting.length === 0 && <p className="text-sm text-ink-muted">Tidak ada pasien menunggu.</p>}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-ink">Daftar Antrean Hari Ini</h2>
                <p className="text-sm text-ink-muted">Pilih pasien untuk mulai pemeriksaan.</p>
              </div>
              <div>
                <label className="form-label" htmlFor="date">Tanggal</label>
                <input id="date" type="date" className="input-field sm:w-52" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>
            {loading ? <LoadingBlock /> : queues.length === 0 ? <EmptyState icon="queue" title="Tidak ada antrean" description="Belum ada pasien pada tanggal ini." /> : (
              <div className="overflow-x-auto">
                <table className="table-base min-w-[760px]">
                  <thead><tr><th>No</th><th>Pasien</th><th>Keluhan/Info</th><th>Tipe</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {queues.map((q) => (
                      <tr key={q.id} className={q.status === "diperiksa" || q.status === "dipanggil" ? "bg-brand-50/40" : ""}>
                        <td><span className="font-semibold text-brand-700">{q.queue_number}</span></td>
                        <td><div className="font-medium text-ink">{q.patient_name}</div><div className="text-xs text-ink-muted">{q.patient_phone || "-"}</div></td>
                        <td className="text-sm text-ink-muted">{q.specialty || "Umum"} • {q.room_name || "-"}</td>
                        <td className="text-ink-muted">{q.queue_type === "walk_in" ? "Walk-in" : "Online"}</td>
                        <td><span className={`badge ${statusBadgeClass(q.status)}`}>{statusLabel(q.status)}</span></td>
                        <td>
                          <div className="flex flex-wrap gap-2">
                            {q.status === "dipanggil" && (
                              <button className="btn btn-primary btn-sm" disabled={!!actionLoading} onClick={() => setStatus(q, "diperiksa")}>
                                {actionLoading === q.id+"diperiksa" && <Spinner className="size-3.5" />} Mulai Periksa
                              </button>
                            )}
                            {q.status === "diperiksa" && (
                              <Link to={`/dokter/pemeriksaan/${q.id}`} className="btn btn-primary btn-sm">Isi Pemeriksaan</Link>
                            )}
                            {q.status === "menunggu" && <span className="text-xs text-ink-muted">Menunggu dipanggil admin</span>}
                            {q.status === "selesai" && <span className="text-xs font-medium text-emerald-700">Selesai</span>}
                            {q.status === "dilewati" && <span className="text-xs font-medium text-amber-700">Dilewati</span>}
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
      </div>
    </div>
  );
}
