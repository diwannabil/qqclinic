import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { PageHeader, LoadingBlock, ConfirmDialog, Spinner } from "../../components/ui.jsx";

const MODULES = [
  { key: "dashboard", label: "Dashboard" },
  { key: "antrean", label: "Antrean" },
  { key: "jadwal", label: "Jadwal Praktik" },
  { key: "pasien", label: "Data Pasien" },
  { key: "dokter", label: "Data Dokter" },
  { key: "rekam_medis", label: "Rekam Medis" },
  { key: "users", label: "Manajemen Pengguna" },
  { key: "permissions", label: "Hak Akses" },
  { key: "settings", label: "Konfigurasi Sistem" },
  { key: "logs", label: "Log Aktivitas" },
];
const ROLES = [
  { key: "super_admin", label: "Super Admin" },
  { key: "admin", label: "Admin/Petugas" },
  { key: "doctor", label: "Dokter" },
  { key: "patient", label: "Pasien" },
];
const ACTIONS = [
  { key: "can_view", label: "Lihat" },
  { key: "can_create", label: "Tambah" },
  { key: "can_update", label: "Ubah" },
  { key: "can_delete", label: "Hapus" },
];

function keyOf(role, module) { return `${role}::${module}`; }

export default function SuperAdminPermissionsPage() {
  const toast = useToast();
  const [matrix, setMatrix] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/permissions");
      const next = {};
      for (const p of (res.data.permissions || [])) next[keyOf(p.role, p.module)] = p;
      for (const r of ROLES) for (const m of MODULES) {
        const k = keyOf(r.key, m.key);
        if (!next[k]) next[k] = { role: r.key, module: m.key, can_view:false, can_create:false, can_update:false, can_delete:false };
      }
      setMatrix(next);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line

  const toggle = (role, module, action) => {
    const k = keyOf(role, module);
    setMatrix((prev) => ({ ...prev, [k]: { ...prev[k], [action]: !prev[k][action] } }));
  };

  const save = async () => {
    setSaving(true);
    try {
      const permissions = Object.values(matrix);
      await api.put("/admin/permissions", { permissions });
      toast.success("Hak akses berhasil disimpan.");
      load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const resetDefaults = async () => {
    const next = {};
    const allow = (role, module, v=true,c=false,u=false,d=false) => { next[keyOf(role,module)] = { role, module, can_view:v, can_create:c, can_update:u, can_delete:d }; };
    MODULES.forEach(m => allow('super_admin', m.key, true, ['users','pasien','dokter','jadwal','antrean','permissions'].includes(m.key), ['users','permissions','settings','pasien','dokter','jadwal','antrean'].includes(m.key), ['users','pasien','dokter','jadwal','antrean'].includes(m.key)));
    MODULES.forEach(m => {
      const map = { dashboard:[1,0,0,0], pasien:[1,1,1,0], dokter:[1,1,1,0], jadwal:[1,1,1,1], antrean:[1,1,1,1], rekam_medis:[0,0,0,0], users:[0,0,0,0], permissions:[0,0,0,0], settings:[0,0,0,0], logs:[0,0,0,0] };
      const x = map[m.key] || [0,0,0,0]; allow('admin', m.key, !!x[0],!!x[1],!!x[2],!!x[3]);
    });
    MODULES.forEach(m => { const map = { dashboard:[1,0,0,0], antrean:[1,0,1,0], rekam_medis:[1,1,0,0], pasien:[1,0,0,0], jadwal:[1,0,0,0] }; const x=map[m.key]||[0,0,0,0]; allow('doctor',m.key,!!x[0],!!x[1],!!x[2],!!x[3]); });
    MODULES.forEach(m => { const map = { dashboard:[1,0,0,0], jadwal:[1,0,0,0], antrean:[1,1,0,0], rekam_medis:[1,0,0,0], pasien:[0,0,1,0] }; const x=map[m.key]||[0,0,0,0]; allow('patient',m.key,!!x[0],!!x[1],!!x[2],!!x[3]); });
    setMatrix(next); setConfirmReset(false);
    toast.info("Default diterapkan. Klik Simpan Perubahan untuk menyimpan.");
  };

  return (
    <div>
      <PageHeader kicker="Super Admin" title="Pengaturan Hak Akses" description="Atur matriks izin akses menu/aksi untuk setiap peran." action={<div className="flex gap-2"><button className="btn btn-secondary" onClick={() => setConfirmReset(true)}>Reset ke Default</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving && <Spinner className="size-4"/>} Simpan Perubahan</button></div>} />
      <div className="card"><div className="card-body">
        {loading ? <LoadingBlock /> : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-[980px]">
              <thead>
                <tr>
                  <th>Modul</th>
                  {ROLES.map((r) => <th key={r.key} className="text-center">{r.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {MODULES.map((m) => (
                  <tr key={m.key}>
                    <td className="font-medium text-ink">{m.label}</td>
                    {ROLES.map((r) => {
                      const p = matrix[keyOf(r.key, m.key)] || {};
                      return (
                        <td key={r.key}>
                          <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5">
                            {ACTIONS.map((a) => (
                              <label key={a.key} className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
                                <input type="checkbox" checked={!!p[a.key]} onChange={() => toggle(r.key, m.key, a.key)} className="size-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500/30" />
                                <span>{a.label}</span>
                              </label>
                            ))}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-xs text-ink-muted ring-1 ring-line">Catatan: Middleware backend tetap memberlakukan aturan role utama untuk endpoint sensitif. Matriks ini disimpan sebagai konfigurasi administrasi sistem.</p>
      </div></div>

      <ConfirmDialog open={confirmReset} title="Reset Hak Akses" message="Kembalikan matriks hak akses ke pengaturan default? Perubahan belum disimpan sampai Anda menekan Simpan Perubahan." confirmLabel="Reset" tone="danger" onClose={() => setConfirmReset(false)} onConfirm={resetDefaults} />
    </div>
  );
}
