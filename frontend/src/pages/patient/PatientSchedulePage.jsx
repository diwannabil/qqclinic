import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, dayName, formatTime } from "../../api/client.js";
import { PageHeader, LoadingBlock, EmptyState } from "../../components/ui.jsx";

export default function PatientSchedulePage() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { const res = await api.get("/schedules"); setSchedules(res.data.schedules || []); }
      catch { setSchedules([]); }
      finally { setLoading(false); }
    })();
  }, []);

  return (
    <div>
      <PageHeader
        kicker="Portal Pasien"
        title="Jadwal Dokter"
        description="Lihat jadwal praktik dokter yang tersedia, lalu daftar antrean sesuai waktu yang cocok."
        action={<Link to="/pasien/daftar-antrean" className="btn btn-primary">Daftar Antrean</Link>}
      />
      <div className="card">
        <div className="card-body">
          {loading ? <LoadingBlock /> : schedules.length === 0 ? <EmptyState icon="calendar" title="Jadwal belum tersedia" description="Jadwal dokter belum ditambahkan oleh admin." /> : (
            <div className="overflow-x-auto">
              <table className="table-base min-w-[760px]">
                <thead><tr><th>Dokter</th><th>Spesialisasi</th><th>Hari</th><th>Jam Praktik</th><th>Kuota</th><th>Ruang</th><th>Status</th></tr></thead>
                <tbody>
                  {schedules.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="grid size-8 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">{(s.doctor_name||"D").slice(0,1)}</div>
                          <span className="font-medium text-ink">{s.doctor_name}</span>
                        </div>
                      </td>
                      <td className="text-ink-muted">{s.specialty || "-"}</td>
                      <td>{dayName(s.day_of_week)}</td>
                      <td className="tabular-nums">{formatTime(s.start_time)} - {formatTime(s.end_time)}</td>
                      <td>{s.quota} pasien</td>
                      <td className="text-ink-muted">{s.room_name || "-"}</td>
                      <td><span className={`badge ${s.is_available ? "badge-done" : "badge-skipped"}`}>{s.is_available ? "Tersedia" : "Tutup"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
