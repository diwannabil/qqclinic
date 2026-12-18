import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatTime, statusBadgeClass, statusLabel } from "../../api/client.js";
import { PageHeader, StatCard, LoadingBlock } from "../../components/ui.jsx";

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { const res = await api.get("/dashboard"); setData(res.data); }
      catch { setData(null); }
      finally { setLoading(false); }
    })();
  }, []);

  const q = data?.todayQueues || {};
  return (
    <div>
      <PageHeader
        kicker="Panel Admin"
        title="Dashboard Admin"
        description="Ringkasan operasional klinik hari ini. Pantau antrean dan jadwal praktik dari satu tempat."
        action={<Link to="/admin/antrean" className="btn btn-primary">Kelola Antrean</Link>}
      />
      {loading ? <LoadingBlock /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Antrean Hari Ini" value={q.total ?? 0} hint="Total pendaftaran hari ini" tone="brand" icon="queue" />
            <StatCard label="Menunggu" value={q.menunggu ?? 0} hint="Belum dipanggil" tone="amber" icon="clock" />
            <StatCard label="Selesai" value={q.selesai ?? 0} hint="Pelayanan selesai" tone="green" icon="check" />
            <StatCard label="Pasien Terdaftar" value={data?.totalPatients ?? 0} hint={`Dokter aktif: ${data?.totalDoctors ?? 0}`} tone="slate" icon="users" />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <div className="card">
              <div className="card-body">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-ink">Antrean Hari Ini</h2>
                    <p className="text-sm text-ink-muted">Antrean terbaru yang masuk hari ini.</p>
                  </div>
                  <Link to="/admin/antrean" className="text-sm font-medium text-brand-700 hover:underline">Lihat semua</Link>
                </div>
                <div className="mt-4 overflow-x-auto">
                  <table className="table-base min-w-[560px]">
                    <thead><tr><th>No</th><th>Pasien</th><th>Dokter</th><th>Status</th></tr></thead>
                    <tbody>
                      {(data?.recentQueues || []).length === 0 ? (
                        <tr><td colSpan={4} className="py-10 text-center text-sm text-ink-muted">Belum ada antrean hari ini.</td></tr>
                      ) : (data?.recentQueues || []).map((r) => (
                        <tr key={r.id}>
                          <td><span className="font-semibold text-brand-700">{r.queue_number}</span></td>
                          <td className="font-medium">{r.patient_name}</td>
                          <td className="text-ink-muted">{r.doctor_name}</td>
                          <td><span className={`badge ${statusBadgeClass(r.status)}`}>{statusLabel(r.status)}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-body">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-ink">Jadwal Praktik Hari Ini</h2>
                    <p className="text-sm text-ink-muted">Dokter yang praktik hari ini.</p>
                  </div>
                  <Link to="/admin/jadwal" className="text-sm font-medium text-brand-700 hover:underline">Kelola jadwal</Link>
                </div>
                <div className="mt-4 space-y-3">
                  {(data?.todaySchedules || []).length === 0 ? (
                    <div className="py-10 text-center text-sm text-ink-muted">Tidak ada jadwal praktik hari ini.</div>
                  ) : (data.todaySchedules || []).map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-slate-50/50 px-4 py-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
                          {(s.doctor_name || "D").slice(0,1)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{s.doctor_name}</p>
                          <p className="truncate text-xs text-ink-muted">{s.specialty || "Umum"} • {s.room_name || "-"} • {formatTime(s.start_time)}-{formatTime(s.end_time)}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[11px] uppercase tracking-wide text-ink-muted">Kuota</p>
                        <p className="text-sm font-semibold text-ink">{s.registered}/{s.quota}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
