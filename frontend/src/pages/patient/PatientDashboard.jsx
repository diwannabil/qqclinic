import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate, formatTime, statusBadgeClass, statusLabel } from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { PageHeader, StatCard, LoadingBlock, EmptyState } from "../../components/ui.jsx";

export default function PatientDashboard() {
  const { user } = useAuth();
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/queues/my-status");
        setQueues(res.data.queues || []);
      } catch {
        setQueues([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const active = queues.find((q) => ["menunggu", "dipanggil", "diperiksa"].includes(q.status));
  const lastDone = queues.find((q) => q.status === "selesai");

  return (
    <div>
      <PageHeader
        kicker="Portal Pasien"
        title={`Halo, ${user?.name?.split(" ")[0] || "Pasien"} 👋`}
        description="Pantau antrean Anda, lihat jadwal dokter, dan daftar kunjungan baru dengan mudah."
        action={<Link to="/pasien/daftar-antrean" className="btn btn-primary">+ Daftar Antrean</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Antrean Aktif" value={active ? active.queue_number : "-"} hint={active ? statusLabel(active.status) : "Tidak ada antrean aktif"} tone="brand" icon="queue" />
        <StatCard label="Status Terakhir" value={active ? statusLabel(active.status) : (lastDone ? "Selesai" : "-")} hint={active ? formatDate(active.visit_date) : "Belum ada kunjungan aktif"} tone="amber" icon="clock" />
        <StatCard label="Total Riwayat" value={queues.length} hint="Kunjungan tercatat" tone="slate" icon="calendar" />
        <StatCard label="Layanan" value="Tersedia" hint="Lihat jadwal praktik dokter" tone="green" icon="check" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-ink">Antrean Aktif</h2>
                <p className="text-sm text-ink-muted">Status antrean terbaru Anda.</p>
              </div>
              <Link to="/pasien/status-antrean" className="text-sm font-medium text-brand-700 hover:underline">Lihat semua</Link>
            </div>
            {loading ? <LoadingBlock /> : !active ? (
              <EmptyState
                icon="queue"
                title="Belum ada antrean aktif"
                description="Ambil nomor antrean untuk kunjungan Anda berikutnya."
                action={<Link to="/pasien/daftar-antrean" className="btn btn-primary">Daftar Antrean</Link>}
              />
            ) : (
              <div className="mt-5 rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-brand-700">Nomor Antrean Anda</p>
                    <p className="mt-2 text-5xl font-bold tracking-tight text-brand-700">{active.queue_number}</p>
                    <div className="mt-5 space-y-1.5">
                      <p className="text-sm font-medium text-ink">{active.doctor_name}</p>
                      <p className="text-sm text-ink-muted">{active.specialty || "Poli Umum"} • {formatDate(active.visit_date)}</p>
                      <p className="text-sm text-ink-muted">Jam praktik: {formatTime(active.start_time)} - {formatTime(active.end_time)}</p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className={`badge ${statusBadgeClass(active.status)}`}>{statusLabel(active.status)}</span>
                    {active.status === "dipanggil" && (
                      <p className="mt-3 max-w-[200px] text-xs font-medium text-brand-700 sm:ml-auto">Nomor Anda sedang dipanggil. Silakan menuju ruang pemeriksaan.</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <h2 className="text-base font-semibold text-ink">Akses Cepat</h2>
            <p className="text-sm text-ink-muted">Menu yang sering digunakan pasien.</p>
            <div className="mt-5 grid gap-3">
              {[
                { to: "/pasien/jadwal", title: "Lihat Jadwal Dokter", desc: "Cek dokter dan jam praktik tersedia.", color: "bg-sky-50 text-sky-700 ring-sky-100", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 2v4M16 2v4M3 9h18"/><rect x="3" y="4" width="18" height="18" rx="2"/></svg> },
                { to: "/pasien/daftar-antrean", title: "Daftar Antrean", desc: "Ambil nomor antrean kunjungan.", color: "bg-brand-50 text-brand-700 ring-brand-100", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg> },
                { to: "/pasien/status-antrean", title: "Status Antrean", desc: "Pantau progres pelayanan Anda.", color: "bg-emerald-50 text-emerald-700 ring-emerald-100", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" strokeLinecap="round"/></svg> },
              ].map((item) => (
                <Link key={item.to} to={item.to} className="group flex items-center gap-4 rounded-2xl border border-line px-4 py-4 transition-all hover:border-brand-200 hover:bg-brand-50/40">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ring-1 ${item.color}`}>{item.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{item.title}</p>
                    <p className="text-xs text-ink-muted">{item.desc}</p>
                  </div>
                  <svg className="text-slate-400 group-hover:text-brand-600 transition-colors" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m9 18 6-6-6-6" strokeLinecap="round"/></svg>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
