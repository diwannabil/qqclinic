import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, dayName, formatTime } from "../../api/client.js";
import { PageHeader, LoadingBlock, EmptyState } from "../../components/ui.jsx";

export default function AdminSchedulesPage() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { (async () => { try { const r = await api.get("/schedules"); setSchedules(r.data.schedules||[]);} catch { setSchedules([]);} finally { setLoading(false);} })(); }, []);
  return (
    <div>
      <PageHeader kicker="Panel Admin" title="Jadwal Praktik" description="Lihat jadwal praktik dokter. Pengelolaan penuh tersedia melalui API/admin lanjutan." action={<Link to="/admin/antrean" className="btn btn-secondary">Ke Antrean</Link>} />
      <div className="card"><div className="card-body">
        {loading ? <LoadingBlock /> : schedules.length === 0 ? <EmptyState icon="calendar" title="Belum ada jadwal" description="Tambahkan jadwal dokter melalui data seeder atau endpoint admin." /> : (
          <div className="overflow-x-auto"><table className="table-base min-w-[760px]"><thead><tr><th>Dokter</th><th>Spesialisasi</th><th>Hari</th><th>Jam</th><th>Kuota</th><th>Ruang</th><th>Status</th></tr></thead><tbody>
            {schedules.map((s) => (<tr key={s.id}><td className="font-medium">{s.doctor_name}</td><td className="text-ink-muted">{s.specialty||"-"}</td><td>{dayName(s.day_of_week)}</td><td className="tabular-nums">{formatTime(s.start_time)} - {formatTime(s.end_time)}</td><td>{s.quota}</td><td className="text-ink-muted">{s.room_name||"-"}</td><td><span className={`badge ${s.is_available?"badge-done":"badge-skipped"}`}>{s.is_available?"Tersedia":"Tutup"}</span></td></tr>))}
          </tbody></table></div>
        )}
      </div></div>
    </div>
  );
}
