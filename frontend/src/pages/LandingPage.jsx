import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, dayName, formatTime } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { BrandMark } from "../components/ui.jsx";

const services = [
  { title: "Pendaftaran Online", desc: "Daftar antrean dari rumah tanpa perlu menunggu lama di klinik.", icon: "📝" },
  { title: "Pemantauan Antrean", desc: "Pantau nomor dan status antrean Anda secara real-time.", icon: "📊" },
  { title: "Jadwal Dokter", desc: "Lihat jadwal praktik dokter dan pilih waktu kunjungan yang sesuai.", icon: "🗓️" },
  { title: "Rekam Medis Digital", desc: "Dokter mencatat hasil pemeriksaan secara rapi dan terstruktur.", icon: "📁" },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [loadingSchedules, setLoadingSchedules] = useState(true);
  const [queueInfo, setQueueInfo] = useState({ summary: { total: 0, menunggu: 0, diperiksa: 0, dipanggil: 0, selesai: 0 }, current: [] });
  const [loadingQueue, setLoadingQueue] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/schedules", { auth: false });
        setSchedules((res.data.schedules || []).slice(0, 8));
      } catch {
        setSchedules([]);
      } finally {
        setLoadingSchedules(false);
      }
    })();
  }, []);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await api.get("/public/queue-summary", { auth: false });
        if (alive) setQueueInfo(res.data || { summary: {}, current: [] });
      } catch {
        if (alive) setQueueInfo({ summary: { total: 0, menunggu: 0, diperiksa: 0, dipanggil: 0, selesai: 0 }, current: [] });
      } finally {
        if (alive) setLoadingQueue(false);
      }
    };
    load();
    const t = setInterval(load, 15000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const summary = queueInfo.summary || {};
  const current = (queueInfo.current || []).slice(0, 4);

  return (
    <div>
      {/* Hero */}
      <section id="beranda" className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_60%_at_20%_10%,rgba(59,130,246,0.16),transparent_60%),radial-gradient(ellipse_50%_40%_at_80%_0%,rgba(186,230,253,0.45),transparent_60%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <span className="page-kicker">
              <span className="size-1.5 rounded-full bg-emerald-500"></span>
              Sistem Informasi Klinik Digital
            </span>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[3.2rem] lg:leading-[1.1]">
              Pelayanan klinik lebih tertib,{" "}
              <span className="text-brand-600">tanpa antre panjang.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-ink-muted">
              QQ Clinic membantu pasien mendaftar antrean secara online, memantau status pelayanan,
              dan memudahkan klinik mengelola operasional harian dalam satu sistem yang rapi.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={isAuthenticated ? (user?.role === "patient" ? "/pasien/daftar-antrean" : "/login") : "/register"}
                className="btn btn-primary px-6 py-3"
              >
                Daftar Antrean
              </Link>
              <a href="#jadwal" className="btn btn-secondary px-6 py-3">Lihat Jadwal Dokter</a>
            </div>
            <div className="mt-10 grid grid-cols-3 gap-4 max-w-lg">
              {[
                { value: "4", label: "Peran pengguna" },
                { value: "Live", label: "Status antrean" },
                { value: "Aman", label: "Akses terkontrol" },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-line bg-white/70 px-4 py-3 backdrop-blur">
                  <p className="text-lg font-semibold text-brand-700">{s.value}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-brand-100/60 to-accent-100/40 blur-1" />
            <div className="card overflow-hidden border-brand-100/80">
              <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-brand-700 to-brand-600 px-6 py-5 text-white">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/20 backdrop-blur">
                    <BrandMark className="size-9 rounded-xl" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">QQ Clinic</p>
                    <p className="text-xs text-brand-100">Pantauan Antrean Hari Ini</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/20">
                  <span className="size-1.5 rounded-full bg-emerald-300 animate-pulse"></span>
                  Live
                </span>
              </div>

              <div className="card-body bg-gradient-to-b from-white to-slate-50/50">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-4">
                    <p className="text-xs font-medium text-brand-700">Total Antrean Hari Ini</p>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-brand-700 tabular-nums">
                      {loadingQueue ? "…" : (summary.total ?? 0)}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">Pasien terdaftar hari ini</p>
                  </div>
                  <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-4">
                    <p className="text-xs font-medium text-violet-700">Sedang Diperiksa</p>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-violet-700 tabular-nums">
                      {loadingQueue ? "…" : (summary.diperiksa ?? 0)}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">Pasien di ruang pemeriksaan</p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-ink">Sedang Dipanggil / Diperiksa</p>
                    <span className="text-xs text-ink-muted">Update otomatis</span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {loadingQueue ? (
                      <div className="rounded-2xl border border-line bg-white px-4 py-6 text-center text-sm text-ink-muted">Memuat data antrean...</div>
                    ) : current.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-line bg-white px-4 py-6 text-center">
                        <p className="text-sm font-medium text-ink">Belum ada antrean aktif</p>
                        <p className="mt-1 text-xs text-ink-muted">Nomor yang dipanggil/diperiksa akan tampil di sini.</p>
                      </div>
                    ) : current.map((q) => (
                      <div key={`${q.queue_number}-${q.status}`} className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${q.status === "dipanggil" ? "border-brand-200 bg-brand-50/60" : "border-violet-200 bg-violet-50/50"}`}>
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`grid size-10 place-items-center rounded-xl text-sm font-bold ring-1 ${q.status === "dipanggil" ? "bg-white text-brand-700 ring-brand-100" : "bg-white text-violet-700 ring-violet-100"}`}>{q.queue_number}</span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">{q.doctor_name || "Dokter"}</p>
                            <p className="truncate text-xs text-ink-muted">{q.room_name || "Ruang Pemeriksaan"}{q.specialty ? ` • ${q.specialty}` : ""}</p>
                          </div>
                        </div>
                        <span className={`badge ${q.status === "dipanggil" ? "badge-called" : "badge-examining"}`}>
                          {q.status === "dipanggil" ? "Dipanggil" : "Diperiksa"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-ink-muted">
                  <span>Menunggu: <span className="font-semibold text-ink">{summary.menunggu ?? 0}</span></span>
                  <span>Selesai: <span className="font-semibold text-ink">{summary.selesai ?? 0}</span></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="layanan" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="page-kicker">Layanan Kami</p>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">Pelayanan klinik yang lebih mudah</h2>
          <p className="mt-3 text-sm leading-6 text-ink-muted">Satu platform untuk pasien, petugas, dokter, dan pengelola sistem.</p>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s) => (
            <div key={s.title} className="card group hover:-translate-y-0.5 transition-transform">
              <div className="card-body">
                <div className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-xl ring-1 ring-brand-100">{s.icon}</div>
                <h3 className="mt-4 text-base font-semibold text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Schedule */}
      <section id="jadwal" className="border-y border-line bg-white/70">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="page-kicker">Jadwal Praktik Dokter</p>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">Temukan jadwal yang sesuai</h2>
              <p className="mt-3 text-sm leading-6 text-ink-muted">Lihat ketersediaan dokter sebelum mendaftar antrean.</p>
            </div>
            <Link to="/register" className="btn btn-secondary">Daftar untuk Ambil Antrean</Link>
          </div>
          <div className="mt-8 overflow-x-auto card">
            <table className="table-base min-w-[720px]">
              <thead>
                <tr>
                  <th>Dokter</th>
                  <th>Spesialisasi</th>
                  <th>Hari</th>
                  <th>Jam Praktik</th>
                  <th>Kuota</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loadingSchedules ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-muted">Memuat jadwal...</td></tr>
                ) : schedules.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-muted">Jadwal belum tersedia. Silakan login sebagai admin untuk menambahkan jadwal.</td></tr>
                ) : schedules.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="grid size-8 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
                          {(s.doctor_name || "D").slice(0,1)}
                        </div>
                        <span className="font-medium text-ink">{s.doctor_name}</span>
                      </div>
                    </td>
                    <td className="text-ink-muted">{s.specialty || "-"}</td>
                    <td>{dayName(s.day_of_week)}</td>
                    <td className="tabular-nums">{formatTime(s.start_time)} - {formatTime(s.end_time)}</td>
                    <td>{s.quota} pasien</td>
                    <td>
                      <span className={`badge ${s.is_available ? "badge-done" : "badge-skipped"}`}>
                        {s.is_available ? "Tersedia" : "Tutup"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Flow */}
      <section id="alur" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="page-kicker">Cara Daftar Antrean</p>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">Mudah dalam 3 langkah</h2>
          <p className="mt-3 text-sm leading-6 text-ink-muted">Alur sederhana agar pasien bisa langsung mendapatkan nomor antrean.</p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            { step: "1", title: "Buat Akun / Masuk", desc: "Daftar sebagai pasien atau masuk ke akun Anda." },
            { step: "2", title: "Pilih Jadwal Dokter", desc: "Pilih dokter, tanggal kunjungan, lalu konfirmasi pendaftaran." },
            { step: "3", title: "Pantau Status Antrean", desc: "Dapatkan nomor antrean dan pantau status pelayanan secara online." },
          ].map((item) => (
            <div key={item.step} className="card">
              <div className="card-body">
                <div className="grid size-10 place-items-center rounded-xl bg-brand-600 text-sm font-bold text-white shadow-sm shadow-brand-600/20">{item.step}</div>
                <h3 className="mt-4 text-base font-semibold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 overflow-hidden rounded-[1.5rem] border border-brand-100 bg-gradient-to-r from-brand-700 to-brand-600 px-6 py-10 text-center text-white shadow-lg shadow-brand-700/15">
          <h3 className="text-2xl font-semibold tracking-tight">Siap menggunakan layanan QQ Clinic?</h3>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-brand-100">Daftar sekarang dan ambil nomor antrean Anda secara online dengan lebih cepat dan nyaman.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn bg-white text-brand-700 hover:bg-brand-50">Daftar Sekarang</Link>
            <Link to="/login" className="btn border border-white/30 bg-transparent text-white hover:bg-white/10">Masuk</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
