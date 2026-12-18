import { useEffect, useState } from "react";
import { api, formatDateTime, roleLabel } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { PageHeader, LoadingBlock, EmptyState, Modal, ConfirmDialog, Spinner } from "../../components/ui.jsx";

const empty = { name: "", email: "", password: "", role: "admin" };

export default function SuperAdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null); // {type:'delete'|'toggle', user}

  const load = async () => {
    setLoading(true);
    try {
      const [uRes, lRes] = await Promise.all([api.get("/admin/users"), api.get("/admin/logs?limit=10")]);
      setUsers(uRes.data.users || []);
      setLogs(lRes.data.logs || []);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line

  const filtered = users.filter((u) => {
    const hay = `${u.name} ${u.email} ${u.role}`.toLowerCase();
    return hay.includes(q.toLowerCase()) && (!roleFilter || u.role === roleFilter);
  });

  const openCreate = () => { setEditing(null); setForm(empty); setErrors({}); setOpen(true); };
  const openEdit = (u) => { setEditing(u); setForm({ name: u.name, email: u.email, password: "", role: u.role }); setErrors({}); setOpen(true); };
  const onChange = (e) => { setForm((p) => ({ ...p, [e.target.name]: e.target.value })); setErrors((p) => ({ ...p, [e.target.name]: "" })); };
  const validate = () => {
    const e = {}; if (!form.name.trim()) e.name = "Nama wajib diisi."; if (!form.email.trim()) e.email = "Email wajib diisi."; else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = "Format email tidak valid.";
    if (!editing && !form.password) e.password = "Kata sandi wajib diisi."; if (form.password && form.password.length < 8) e.password = "Kata sandi minimal 8 karakter."; if (!form.role) e.role = "Role wajib dipilih."; return e;
  };

  const save = async (e) => {
    e.preventDefault(); const errs = validate(); if (Object.keys(errs).length) return setErrors(errs); setSaving(true);
    try {
      const payload = { ...form }; if (!payload.password) delete payload.password;
      if (editing) await api.put(`/admin/users/${editing.id}`, payload); else await api.post('/admin/users', payload);
      toast.success(editing ? 'Pengguna diperbarui.' : 'Pengguna berhasil dibuat.'); setOpen(false); load();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const doConfirm = async () => {
    if (!confirm) return; setSaving(true);
    try {
      if (confirm.type === 'delete') { await api.del(`/admin/users/${confirm.user.id}`); toast.success('Pengguna dihapus.'); }
      else { await api.patch(`/admin/users/${confirm.user.id}/status`, { isActive: !confirm.user.is_active }); toast.success(`Pengguna ${!confirm.user.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`); }
      setConfirm(null); load();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader kicker="Super Admin" title="Manajemen Pengguna" description="Kelola akun pengguna, peran, dan status aktif." action={<button className="btn btn-primary" onClick={openCreate}>+ Tambah Pengguna</button>} />
      <div className="card"><div className="card-body">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input className="input-field sm:max-w-xs" placeholder="Cari nama/email..." value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="input-field sm:max-w-[220px]" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">Semua Role</option>
            <option value="super_admin">Super Admin</option>
            <option value="admin">Admin/Petugas</option>
            <option value="doctor">Dokter</option>
            <option value="patient">Pasien</option>
          </select>
          <span className="text-sm text-ink-muted sm:ml-auto">{filtered.length} pengguna</span>
        </div>
        {loading ? <LoadingBlock /> : filtered.length === 0 ? <EmptyState icon="user" title="Pengguna tidak ditemukan" description="Coba ubah kata kunci atau filter role." /> : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-[960px]">
              <thead><tr><th>Nama</th><th>Email</th><th>Role</th><th>Status</th><th>Login Terakhir</th><th>Aksi</th></tr></thead>
              <tbody>{filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="grid size-8 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">{(u.name||"U").slice(0,1)}</div>
                      <span className="font-medium text-ink">{u.name}</span>
                    </div>
                  </td>
                  <td className="text-ink-muted">{u.email}</td>
                  <td>{roleLabel(u.role)}</td>
                  <td><span className={`badge ${u.is_active ? 'badge-done' : 'badge-skipped'}`}>{u.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
                  <td className="text-xs text-ink-muted">{u.last_login_at ? formatDateTime(u.last_login_at) : '-'}</td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(u)}>Edit</button>
                      <button className="btn btn-sm bg-amber-50 text-amber-700 hover:bg-amber-100 ring-1 ring-amber-200/60" onClick={() => setConfirm({ type: 'toggle', user: u })}>{u.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
                      <button className="btn btn-sm bg-red-50 text-red-700 hover:bg-red-100 ring-1 ring-red-200/60" onClick={() => setConfirm({ type: 'delete', user: u })}>Hapus</button>
                    </div>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div></div>

      <div className="mt-6 card"><div className="card-body">
        <h2 className="text-base font-semibold text-ink">Log Aktivitas Terbaru</h2>
        <p className="text-sm text-ink-muted">Aktivitas terbaru dari pengguna sistem.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="table-base min-w-[760px]">
            <thead><tr><th>Waktu</th><th>Pengguna</th><th>Modul</th><th>Aksi</th><th>Status</th></tr></thead>
            <tbody>{logs.length === 0 ? <tr><td colSpan={5} className="py-8 text-center text-sm text-ink-muted">Belum ada log.</td></tr> : logs.map((l) => (
              <tr key={l.id}><td className="text-xs text-ink-muted">{formatDateTime(l.created_at)}</td><td className="font-medium">{l.user_name || '-'}</td><td className="text-ink-muted">{l.module}</td><td>{l.action}</td><td><span className={`badge ${l.status === 'success' ? 'badge-done' : 'bg-red-50 text-red-700 ring-1 ring-red-200/60'}`}>{l.status === 'success' ? 'Berhasil' : 'Gagal'}</span></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div></div>

      <Modal open={open} title={editing ? 'Edit Pengguna' : 'Tambah Pengguna'} onClose={() => setOpen(false)} footer={<><button className="btn btn-secondary" onClick={() => setOpen(false)} disabled={saving}>Batal</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving && <Spinner className="size-4"/>} Simpan</button></>}>
        <form className="space-y-4" onSubmit={save}>
          <div><label className="form-label">Nama <span className="text-red-500">*</span></label><input name="name" className="input-field" value={form.name} onChange={onChange} />{errors.name && <p className="form-error">{errors.name}</p>}</div>
          <div><label className="form-label">Email <span className="text-red-500">*</span></label><input name="email" type="email" className="input-field" value={form.email} onChange={onChange} />{errors.email && <p className="form-error">{errors.email}</p>}</div>
          <div><label className="form-label">Role <span className="text-red-500">*</span></label><select name="role" className="input-field" value={form.role} onChange={onChange}><option value="admin">Admin/Petugas Klinik</option><option value="doctor">Dokter</option><option value="super_admin">Super Admin</option><option value="patient">Pasien</option></select>{errors.role && <p className="form-error">{errors.role}</p>}</div>
          <div><label className="form-label">{editing ? 'Kata Sandi Baru (opsional)' : 'Kata Sandi *'}</label><input name="password" type="password" className="input-field" value={form.password} onChange={onChange} placeholder={editing ? "Kosongkan jika tidak diubah" : "Minimal 8 karakter"} />{errors.password && <p className="form-error">{errors.password}</p>}</div>
        </form>
      </Modal>

      <ConfirmDialog open={!!confirm} title={confirm?.type === 'delete' ? 'Hapus Pengguna' : (confirm?.user?.is_active ? 'Nonaktifkan Pengguna' : 'Aktifkan Pengguna')}
        message={confirm?.type === 'delete' ? `Hapus akun ${confirm.user.name}? Tindakan ini tidak dapat dibatalkan.` : `Ubah status akun ${confirm?.user?.name} menjadi ${confirm?.user?.is_active ? 'nonaktif' : 'aktif'}?`}
        confirmLabel={confirm?.type === 'delete' ? 'Hapus' : 'Ya, lanjutkan'} loading={saving} onClose={() => setConfirm(null)} onConfirm={doConfirm} />
    </div>
  );
}
