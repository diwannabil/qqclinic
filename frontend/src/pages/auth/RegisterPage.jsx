import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { Spinner, BrandMark } from "../../components/ui.jsx";

const initial = { name: "", email: "", password: "", confirmPassword: "", nik: "", phone: "", birthDate: "", gender: "", bloodType: "", address: "" };

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const onChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setErrors((p) => ({ ...p, [e.target.name]: "" }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Nama lengkap wajib diisi.";
    if (!form.email.trim()) e.email = "Email wajib diisi.";
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = "Format email tidak valid.";
    if (!form.password) e.password = "Kata sandi wajib diisi.";
    else if (form.password.length < 8) e.password = "Kata sandi minimal 8 karakter.";
    if (form.confirmPassword !== form.password) e.confirmPassword = "Konfirmasi kata sandi tidak cocok.";
    if (form.nik && !/^\d{16}$/.test(form.nik)) e.nik = "NIK harus 16 digit angka.";
    if (form.phone && !/^[0-9+()\-\s]{8,20}$/.test(form.phone)) e.phone = "Nomor telepon tidak valid.";
    return e;
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const next = validate();
    if (Object.keys(next).length) return setErrors(next);
    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        nik: form.nik || undefined,
        phone: form.phone || undefined,
        birthDate: form.birthDate || undefined,
        gender: form.gender || undefined,
        bloodType: form.bloodType || undefined,
        address: form.address || undefined,
      });
      toast.success("Registrasi berhasil. Selamat datang!");
      navigate("/pasien", { replace: true });
    } catch (err) {
      toast.error(err.message || "Registrasi gagal.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <BrandMark className="size-14" />
          </div>
          <p className="page-kicker mb-3">Pendaftaran Pasien</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Buat akun QQ Clinic</h1>
          <p className="mt-3 text-sm leading-6 text-ink-muted">Daftar untuk mengambil nomor antrean dan memantau layanan klinik secara online.</p>
        </div>
        <div className="card">
          <div className="card-body sm:p-8">
            <form onSubmit={onSubmit} className="space-y-6" noValidate>
              <div>
                <h2 className="text-sm font-semibold text-ink">Informasi Akun</h2>
                <p className="mt-1 text-xs text-ink-muted">Data ini digunakan untuk masuk ke sistem.</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="form-label" htmlFor="name">Nama Lengkap <span className="text-red-500">*</span></label>
                    <input id="name" name="name" className="input-field" value={form.name} onChange={onChange} placeholder="Nama sesuai identitas" />
                    {errors.name && <p className="form-error">{errors.name}</p>}
                  </div>
                  <div>
                    <label className="form-label" htmlFor="email">Email <span className="text-red-500">*</span></label>
                    <input id="email" name="email" type="email" className="input-field" value={form.email} onChange={onChange} placeholder="nama@email.com" />
                    {errors.email && <p className="form-error">{errors.email}</p>}
                  </div>
                  <div>
                    <label className="form-label" htmlFor="phone">No. Telepon</label>
                    <input id="phone" name="phone" className="input-field" value={form.phone} onChange={onChange} placeholder="08xxxxxxxxxx" />
                    {errors.phone && <p className="form-error">{errors.phone}</p>}
                  </div>
                  <div>
                    <label className="form-label" htmlFor="password">Kata Sandi <span className="text-red-500">*</span></label>
                    <input id="password" name="password" type="password" className="input-field" value={form.password} onChange={onChange} placeholder="Minimal 8 karakter" />
                    {errors.password && <p className="form-error">{errors.password}</p>}
                  </div>
                  <div>
                    <label className="form-label" htmlFor="confirmPassword">Konfirmasi Kata Sandi <span className="text-red-500">*</span></label>
                    <input id="confirmPassword" name="confirmPassword" type="password" className="input-field" value={form.confirmPassword} onChange={onChange} placeholder="Ulangi kata sandi" />
                    {errors.confirmPassword && <p className="form-error">{errors.confirmPassword}</p>}
                  </div>
                </div>
              </div>

              <div className="border-t border-line pt-6">
                <h2 className="text-sm font-semibold text-ink">Data Pasien (Opsional)</h2>
                <p className="mt-1 text-xs text-ink-muted">Boleh dilengkapi sekarang atau nanti.</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="form-label" htmlFor="nik">NIK</label>
                    <input id="nik" name="nik" className="input-field" value={form.nik} onChange={onChange} placeholder="16 digit NIK" maxLength={16} />
                    {errors.nik && <p className="form-error">{errors.nik}</p>}
                  </div>
                  <div>
                    <label className="form-label" htmlFor="birthDate">Tanggal Lahir</label>
                    <input id="birthDate" name="birthDate" type="date" className="input-field" value={form.birthDate} onChange={onChange} />
                  </div>
                  <div>
                    <label className="form-label" htmlFor="gender">Jenis Kelamin</label>
                    <select id="gender" name="gender" className="input-field" value={form.gender} onChange={onChange}>
                      <option value="">Pilih</option>
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label" htmlFor="bloodType">Golongan Darah</label>
                    <select id="bloodType" name="bloodType" className="input-field" value={form.bloodType} onChange={onChange}>
                      <option value="">Pilih</option>
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="AB">AB</option>
                      <option value="O">O</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="form-label" htmlFor="address">Alamat</label>
                    <textarea id="address" name="address" className="input-field min-h-24" value={form.address} onChange={onChange} placeholder="Alamat domisili" />
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-ink-muted">Sudah punya akun? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Masuk</Link></p>
                <button type="submit" className="btn btn-primary justify-center px-6" disabled={loading}>
                  {loading && <Spinner className="size-4" />} {loading ? "Mendaftarkan..." : "Daftar Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
