import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { PageHeader, LoadingBlock, EmptyState } from "../../components/ui.jsx";

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { (async () => { try { const r = await api.get("/doctors"); setDoctors(r.data.doctors||[]);} catch { setDoctors([]);} finally { setLoading(false);} })(); }, []);
  return (
    <div>
      <PageHeader kicker="Panel Admin" title="Data Dokter" description="Daftar dokter dan informasi praktik." />
      <div className="card"><div className="card-body">
        {loading ? <LoadingBlock /> : doctors.length === 0 ? <EmptyState icon="user" title="Belum ada dokter" description="Data dokter belum tersedia." /> : (
          <div className="overflow-x-auto"><table className="table-base min-w-[760px]"><thead><tr><th>Nama</th><th>Spesialisasi</th><th>SIP</th><th>Ruang</th><th>Telepon</th></tr></thead><tbody>
            {doctors.map((d) => (<tr key={d.id}><td className="font-medium">{d.name}</td><td className="text-ink-muted">{d.specialty||"-"}</td><td className="tabular-nums text-ink-muted">{d.sip_number||"-"}</td><td className="text-ink-muted">{d.room_name||"-"}</td><td className="text-ink-muted">{d.phone||"-"}</td></tr>))}
          </tbody></table></div>
        )}
      </div></div>
    </div>
  );
}
