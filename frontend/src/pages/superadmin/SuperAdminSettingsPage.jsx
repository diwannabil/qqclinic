import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { PageHeader, LoadingBlock, Spinner, ConfirmDialog } from "../../components/ui.jsx";

export default function SuperAdminSettingsPage() {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/settings');
      const s = res.data.settings || {};
      setForm({
        clinicName: s.clinic_name || '',
        clinicDescription: s.clinic_description || '',
        logoUrl: s.logo_url || '',
        appVersion: s.app_version || '1.0.0',
        queuePrefix: s.queue_prefix || 'A',
        serviceDurationMins: s.service_duration_mins ?? 15,
        enableEmailNotif: !!s.enable_email_notif,
        enableWaNotif: !!s.enable_wa_notif,
        adminEmail: s.admin_email || '',
        notificationTemplate: s.notification_template || '',
        themeMode: s.theme_mode || 'light',
        language: s.language || 'id',
      });
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((p) => ({ ...p, [name]: type === 'checkbox' ? checked : value }));
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', {
        ...form,
        serviceDurationMins: Number(form.serviceDurationMins),
      });
      toast.success('Konfigurasi sistem berhasil disimpan.');
      load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const reset = () => {
    setForm((p) => ({
      ...p,
      clinicName: 'QQ Clinic',
      clinicDescription: 'Klinik layanan kesehatan umum dan spesialis di Tasikmalaya.',
      queuePrefix: 'A',
      serviceDurationMins: 15,
      enableEmailNotif: false,
      enableWaNotif: false,
      themeMode: 'light',
      language: 'id',
      notificationTemplate: 'Halo {nama}, nomor antrean Anda {nomor} untuk {dokter} pada {tanggal}. Mohon hadir 10 menit sebelum jadwal.'
    }));
    setConfirmReset(false);
    toast.info('Nilai default diterapkan. Klik Simpan Perubahan untuk menyimpan.');
  };

  if (loading || !form) return <LoadingBlock />;

  return (
    <div>
      <PageHeader kicker="Super Admin" title="Konfigurasi Sistem" description="Atur pengaturan umum, antrean, notifikasi, dan tampilan aplikasi." action={<div className="flex gap-2"><button className="btn btn-secondary" onClick={() => setConfirmReset(true)}>Reset ke Default</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving && <Spinner className="size-4"/>} Simpan Perubahan</button></div>} />
      <form className="space-y-6" onSubmit={save}>
        <div className="card"><div className="card-body">
          <h2 className="text-base font-semibold text-ink">Pengaturan Umum</h2>
          <p className="mt-1 text-sm text-ink-muted">Identitas utama aplikasi klinik.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><label className="form-label">Nama Klinik</label><input name="clinicName" className="input-field" value={form.clinicName} onChange={onChange} /></div>
            <div><label className="form-label">Versi Sistem</label><input name="appVersion" className="input-field" value={form.appVersion} onChange={onChange} /></div>
            <div className="sm:col-span-2"><label className="form-label">Deskripsi Klinik</label><textarea name="clinicDescription" className="input-field min-h-20" value={form.clinicDescription} onChange={onChange} /></div>
            <div className="sm:col-span-2"><label className="form-label">URL Logo (opsional)</label><input name="logoUrl" className="input-field" value={form.logoUrl} onChange={onChange} placeholder="https://..." /></div>
          </div>
        </div></div>

        <div className="card"><div className="card-body">
          <h2 className="text-base font-semibold text-ink">Pengaturan Antrean</h2>
          <p className="mt-1 text-sm text-ink-muted">Kendalikan format nomor antrean dan estimasi layanan.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><label className="form-label">Awalan Nomor Antrean</label><input name="queuePrefix" className="input-field" value={form.queuePrefix} onChange={onChange} maxLength={5} /><p className="form-hint">Contoh: A menghasilkan A-001.</p></div>
            <div><label className="form-label">Durasi Layanan (menit)</label><input name="serviceDurationMins" type="number" min="1" className="input-field" value={form.serviceDurationMins} onChange={onChange} /></div>
          </div>
        </div></div>

        <div className="card"><div className="card-body">
          <h2 className="text-base font-semibold text-ink">Pengaturan Notifikasi</h2>
          <p className="mt-1 text-sm text-ink-muted">Konfigurasi saluran notifikasi klinik.</p>
          <div className="mt-5 space-y-4">
            <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" name="enableEmailNotif" checked={form.enableEmailNotif} onChange={onChange} className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500/30" /> Aktifkan notifikasi Email</label>
            <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" name="enableWaNotif" checked={form.enableWaNotif} onChange={onChange} className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500/30" /> Aktifkan notifikasi WhatsApp</label>
            <div><label className="form-label">Email Admin</label><input name="adminEmail" type="email" className="input-field" value={form.adminEmail} onChange={onChange} /></div>
            <div><label className="form-label">Template Notifikasi</label><textarea name="notificationTemplate" className="input-field min-h-24" value={form.notificationTemplate} onChange={onChange} /><p className="form-hint">Placeholder: {'{nama}'}, {'{nomor}'}, {'{dokter}'}, {'{tanggal}'}.</p></div>
          </div>
        </div></div>

        <div className="card"><div className="card-body">
          <h2 className="text-base font-semibold text-ink">Pengaturan Tampilan</h2>
          <p className="mt-1 text-sm text-ink-muted">Preferensi tampilan aplikasi.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><label className="form-label">Mode Tema</label><select name="themeMode" className="input-field" value={form.themeMode} onChange={onChange}><option value="light">Terang</option><option value="dark">Gelap</option></select></div>
            <div><label className="form-label">Bahasa</label><select name="language" className="input-field" value={form.language} onChange={onChange}><option value="id">Bahasa Indonesia</option><option value="en">English</option></select></div>
          </div>
        </div></div>

        <div className="flex justify-end gap-3">
          <button type="button" className="btn btn-secondary" onClick={() => setConfirmReset(true)}>Reset ke Default</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving && <Spinner className="size-4"/>} Simpan Perubahan</button>
        </div>
      </form>

      <ConfirmDialog open={confirmReset} title="Reset Konfigurasi" message="Kembalikan nilai formulir ke default? Perubahan baru tersimpan setelah Anda menekan Simpan Perubahan." confirmLabel="Reset" tone="danger" onClose={() => setConfirmReset(false)} onConfirm={reset} />
    </div>
  );
}
