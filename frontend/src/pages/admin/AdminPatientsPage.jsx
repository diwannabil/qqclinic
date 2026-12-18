import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { PageHeader, LoadingBlock, EmptyState } from "../../components/ui.jsx";

export default function AdminPatientsPage() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { (async () => { try { const r = await api.get("/patients"); setPatients(r.data.patients||[]);} catch { setPatients([]);} finally { setLoading(false);} })(); }, []);
  return (
    <div>
      <PageHeader kicker="Panel Admin" title="Data Pasien" description="Daftar pasien yang terdaftar di QQ Clinic." />
      <div className="card"><div className="card-body">
        {loading ? <LoadingBlock /> : patients.length === 0 ? <EmptyState icon="user" title="Belum ada pasien" description="Data pasien akan muncul setelah ada pendaftaran." /> : (
          <div className="overflow-x-auto"><table className="table-base min-w-[760px]"><thead><tr><th>Nama</th><th>Email</th><th>NIK</th><th>Telepon</th><th>Gender</th></tr></thead><tbody>
            {patients.map((p) => (<tr key={p.id}><td className="font-medium">{p.name}</td><td className="text-ink-muted">{p.email}</td><td className="tabular-nums text-ink-muted">{p.nik||"-"}</td><td className="text-ink-muted">{p.phone||"-"}</td><td className="text-ink-muted">{p.gender === "L" ? "Laki-laki" : p.gender === "P" ? "Perempuan" : "-"}</td></tr>))}
          </tbody></table></div>
        )}
      </div></div>
    </div>
  );
}
