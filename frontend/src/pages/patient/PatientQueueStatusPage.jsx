import { useEffect, useState } from "react";
import { api, formatDate, formatTime, statusBadgeClass, statusLabel } from "../../api/client.js";
import { PageHeader, LoadingBlock, EmptyState } from "../../components/ui.jsx";

export default function PatientQueueStatusPage() {
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/queues/my-status");
      setQueues(res.data.queues || []);
    } catch {
      setQueues([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const active = queues.find((q) => ["menunggu", "dipanggil", "diperiksa", "dilewati"].includes(q.status));

  return (
    <div>
      <PageHeader
        kicker="Portal Pasien"
        title="Status Antrean"
        description="Pantau nomor antrean dan status pelayanan Anda secara real-time."
        action={<button className="btn btn-secondary" onClick={load}>Refresh</button>}
      />

      {loading ? <LoadingBlock /> : queues.length === 0 ? (
        <div className="card"><div className="card-body"><EmptyState icon="queue" title="Belum ada antrean" description="Anda belum pernah mendaftar antrean. Silakan daftar antrean terlebih dahulu." /></div></div>
      ) : (
        <div className="space-y-6">
          {active && (
            <div className="card overflow-hidden border-brand-200">
              <div className="bg-gradient-to-r from-brand-700 to-brand-600 px-6 py-4 text-white">
                <p className="text-sm font-medium text-brand-100">Antrean Aktif Anda</p>
              </div>
              <div className="card-body">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-6xl font-bold tracking-tight text-brand-700">{active.queue_number}</p>
                    <div className="mt-4 space-y-1">
                      <p className="font-medium text-ink">{active.doctor_name} {active.specialty ? `(${active.specialty})` : ""}</p>
                      <p className="text-sm text-ink-muted">{formatDate(active.visit_date)} • {formatTime(active.start_time)} - {formatTime(active.end_time)} • {active.room_name || "Ruang praktik"}</p>
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <span className={`badge ${statusBadgeClass(active.status)}`}>{statusLabel(active.status)}</span>
                    <p className="mt-3 text-xs text-ink-muted max-w-[240px] sm:ml-auto">
                      {active.status === "dipanggil"
                        ? "Nomor Anda sedang dipanggil. Silakan menuju ruang pemeriksaan."
                        : "Tunjukkan nomor ini saat dipanggil petugas."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-body">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">Riwayat Antrean</h2>
                  <p className="text-sm text-ink-muted">Daftar antrean yang pernah Anda ambil.</p>
                </div>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="table-base min-w-[760px]">
                  <thead><tr><th>No. Antrean</th><th>Tanggal</th><th>Dokter</th><th>Jam</th><th>Tipe</th><th>Status</th></tr></thead>
                  <tbody>
                    {queues.map((q) => (
                      <tr key={q.id}>
                        <td><span className="font-semibold text-brand-700">{q.queue_number}</span></td>
                        <td>{formatDate(q.visit_date)}</td>
                        <td className="font-medium">{q.doctor_name}</td>
                        <td className="tabular-nums text-ink-muted">{formatTime(q.start_time)} - {formatTime(q.end_time)}</td>
                        <td><span className="text-ink-muted">{q.queue_type === "walk_in" ? "Walk-in" : "Online"}</span></td>
                        <td><span className={`badge ${statusBadgeClass(q.status)}`}>{statusLabel(q.status)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
