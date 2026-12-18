import { Link, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { roleHome } from "../api/client.js";
import { BrandLockup, BrandMark } from "../components/ui.jsx";

export default function PublicLayout() {
  const { isAuthenticated, user, logout } = useAuth();
  return (
    <div className="min-h-dvh bg-surface text-ink">
      <a href="#konten" className="skip-link">Lewati ke konten utama</a>
      <header className="sticky top-0 z-30 border-b border-line/70 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <BrandLockup />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
            <a href="/#beranda" className="nav-link">Beranda</a>
            <a href="/#layanan" className="nav-link">Layanan</a>
            <a href="/#jadwal" className="nav-link">Jadwal Dokter</a>
            <a href="/#alur" className="nav-link">Cara Antrean</a>
          </nav>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <span className="hidden text-sm text-ink-muted lg:inline">Halo, <span className="font-medium text-ink">{user?.name?.split(" ")[0]}</span></span>
                <Link to={roleHome(user.role)} className="btn btn-primary btn-sm sm:px-4 sm:py-2.5 sm:text-sm">Dashboard</Link>
                <button onClick={() => logout()} className="btn btn-ghost text-sm">Keluar</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">Masuk</Link>
                <Link to="/register" className="btn btn-primary">Daftar</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="konten"><Outlet /></main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_.8fr_.8fr]">
          <div>
            <div className="flex items-center gap-3">
              <BrandMark className="size-10" />
              <div>
                <p className="font-semibold text-ink">QQ Clinic</p>
                <p className="text-xs text-ink-muted">Klinik Pratama</p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-6 text-ink-muted">
              Sistem informasi antrean dan manajemen klinik berbasis web untuk pelayanan yang lebih tertib, cepat, dan nyaman.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Menu</p>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li><a href="/#layanan" className="hover:text-brand-700 transition-colors">Layanan</a></li>
              <li><a href="/#jadwal" className="hover:text-brand-700 transition-colors">Jadwal Dokter</a></li>
              <li><a href="/#alur" className="hover:text-brand-700 transition-colors">Cara Daftar Antrean</a></li>
              <li><Link to="/login" className="hover:text-brand-700 transition-colors">Masuk Akun</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Informasi Klinik</p>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li className="flex gap-2"><span className="text-brand-600">•</span>Tasikmalaya, Jawa Barat</li>
              <li className="flex gap-2"><span className="text-brand-600">•</span>Senin – Sabtu, 08.00 – 17.00</li>
              <li className="flex gap-2"><span className="text-brand-600">•</span>admin@qqclinic.test</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line px-4 py-5 text-center text-xs text-ink-muted">
          © 2026 QQ Clinic. Sistem Informasi Antrean & Manajemen Klinik.
        </div>
      </footer>
    </div>
  );
}
