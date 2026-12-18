import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDateTime, roleLabel } from "../../api/client.js";
import { PageHeader, StatCard, LoadingBlock } from "../../components/ui.jsx";

export default function SuperAdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { const res = await api.get("/admin/dashboard-stats"); setData(res.data); }
      catch { setData(null); }
      finally { setLoading(false); }
    })();
  }, []);

  const users = data?.users || {};
  const maxTrend = Math.max(1, ...(data?.weeklyQueueTrend || []).map((x) => x.total));

  return (
    <div>
      <PageHeader kicker="Super Admin" title="Dashboard Super Admin" description="Pantau pengguna, aktivitas, dan kondisi sistem QQ Clinic." />
      {loading ? <LoadingBlock /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Akun" value={users.total ?? 0} hint={`${users.active ?? 0} aktif, ${users.inactive ?? 0} nonaktif`} tone="brand" icon="users" />
            <StatCard label="Admin/Petugas" value={users.admin ?? 0} hint="Akun operasional klinik" tone="slate" icon="users" />
            <StatCard label="Dokter" value={users.doctor ?? 0} hint={`Pasien: ${users.patient ?? 0}`} tone="green" icon="check" />
            <StatCard label="Antrean Hari Ini" value={data?.todayQueues?.total ?? 0} hint={`Selesai: ${data?.todayQueues?.selesai ?? 0}`} tone="amber" icon="queue" />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <div className="card">
              <div className="card-body">
                <h2 className="text-base font-semibold text-ink">Tren Antrean 7 Hari</h2>
                <p className="text-sm text-ink-muted">Jumlah antrean per hari.</p>
                <div className="mt-6 flex h-56 items-end gap-3">
                  {(data?.weeklyQueueTrend || []).length === 0 ? (
                    <p className="m-auto text-sm text-ink-muted">Belum ada data tren.</p>
                  ) : (data.weeklyQueueTrend || []).map((d) => (
                    <div key={d.date} className="flex flex-1 flex-col items-center gap-2">
                      <div className="w-full rounded-t-xl bg-gradient-to-t from-brand-600 to-brand-400 shadow-sm" style={{ height: `${Math.max(8, (d.total / maxTrend) * 160)}px` }} title={`${d.total} antrean`} />
                      <span className="text-[11px] text-ink-muted">{String(d.date).slice(5)}</span>
                      <span className="text-xs font-medium text-ink">{d.total}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-body">
                <h2 className="text-base font-semibold text-ink">Distribusi Pengguna</h2>
                <p className="text-sm text-ink-muted">Ringkasan akun berdasarkan peran.</p>
                <div className="mt-5 space-y-4">
                  {[
                    ["Super Admin", users.super_admin ?? 0, "bg-brand-700"],
                    ["Admin/Petugas", users.admin ?? 0, "bg-brand-500"],
                    ["Dokter", users.doctor ?? 0, "bg-sky-400"],
                    ["Pasien", users.patient ?? 0, "bg-slate-300"],
                  ].map(([label, value, color]) => {
                    const pct = users.total ? Math.round((value / users.total) * 100) : 0;
                    return (
                      <div key={label}>
                        <div className="mb-1.5 flex justify-between text-sm"><span className="text-ink-muted">{label}</span><span className="font-medium text-ink">{value} <span className="text-ink-muted font-normal">({pct}%)</span></span></div>
                        <div className="h-2.5 rounded-full bg-slate-100"><div className={`h-2.5 rounded-full ${color}`} style={{ width: `${pct}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <Link to="/super-admin/pengguna" className="btn btn-secondary justify-center">Kelola Pengguna</Link>
                  <Link to="/super-admin/hak-akses" className="btn btn-secondary justify-center">Hak Akses</Link>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 card">
            <div className="card-body">
              <div>
                <h2 className="text-base font-semibold text-ink">Aktivitas Terbaru</h2>
                <p className="text-sm text-ink-muted">Log aktivitas sistem terbaru.</p>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="table-base min-w-[760px]">
                  <thead><tr><th>Waktu</th><th>Pengguna</th><th>Role</th><th>Modul</th><th>Aksi</th><th>Status</th></tr></thead>
                  <tbody>
                    {(data?.recentLogs || []).length === 0 ? (
                      <tr><td colSpan={6} className="py-10 text-center text-sm text-ink-muted">Belum ada aktivitas.</td></tr>
                    ) : (data.recentLogs || []).map((l) => (
                      <tr key={l.id}>
                        <td className="text-xs text-ink-muted">{formatDateTime(l.created_at)}</td>
                        <td className="font-medium">{l.user_name || "Sistem"}</td>
                        <td className="text-ink-muted">{l.user_role ? roleLabel(l.user_role) : "-"}</td>
                        <td className="text-ink-muted">{l.module}</td>
                        <td>{l.action}</td>
                        <td><span className={`badge ${l.status === "success" ? "badge-done" : "bg-red-50 text-red-700 ring-1 ring-red-200/60"}`}>{l.status === "success" ? "Berhasil" : "Gagal"}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
