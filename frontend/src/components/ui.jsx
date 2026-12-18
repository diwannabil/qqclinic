import logoImg from "../assets/logo.jpeg";

export function BrandMark({ className = "size-10", imgClassName = "" }) {
  return (
    <span className={`brand-mark ${className}`}>
      <img src={logoImg} alt="Logo QQ Clinic" className={imgClassName} />
    </span>
  );
}

export function BrandLockup({ subtitle = "Antrean & Manajemen Klinik", className = "", showSubtitle = true }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <BrandMark className="size-10 shrink-0" />
      <div className="leading-tight min-w-0">
        <p className="text-sm font-semibold text-ink tracking-tight">QQ Clinic</p>
        {showSubtitle && <p className="truncate text-xs text-ink-muted">{subtitle}</p>}
      </div>
    </div>
  );
}

export function Spinner({ className = "size-5" }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4A4 4 0 008 12H4z" />
    </svg>
  );
}

export function LoadingBlock({ label = "Memuat data..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-sm text-ink-muted">
      <div className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <Spinner className="size-5" />
      </div>
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title = "Belum ada data", description, action, icon = "calendar" }) {
  const icons = {
    calendar: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 7V3m8 4V3M4 11h16M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z" strokeLinecap="round"/></svg>,
    queue: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" strokeLinecap="round"/></svg>,
    user: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/></svg>,
  };
  return (
    <div className="py-12 text-center">
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
        {icons[icon] || icons.calendar}
      </div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, action, kicker }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {kicker && <span className="page-kicker mb-3">{kicker}</span>}
        <h1 className="text-2xl sm:text-[1.7rem] font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-ink-muted leading-6">{description}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "brand", icon }) {
  const tones = {
    brand: "bg-brand-50 text-brand-700 ring-brand-100",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
    red: "bg-red-50 text-red-700 ring-red-100",
  };
  const icons = {
    queue: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" strokeLinecap="round"/></svg>,
    clock: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3" strokeLinecap="round"/></svg>,
    check: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m9 12 2 2 4-5" strokeLinecap="round" strokeLinejoin="round"/><circle cx="12" cy="12" r="9"/></svg>,
    users: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>,
    calendar: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 2v4M16 2v4M3 9h18"/><rect x="3" y="4" width="18" height="18" rx="2"/></svg>,
  };
  return (
    <div className="card">
      <div className="card-body">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink-muted">{label}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-ink">{value ?? "-"}</p>
            {hint && <p className="mt-1.5 text-xs text-ink-muted leading-5">{hint}</p>}
          </div>
          <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ring-1 ${tones[tone] || tones.brand}`}>
            {icons[icon] || icons.queue}
          </span>
        </div>
      </div>
    </div>
  );
}

export function Modal({ open, title, children, onClose, footer, wide = false }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div className={`relative w-full ${wide ? "max-w-3xl" : "max-w-lg"} rounded-card border border-line bg-white shadow-xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-slate-100 hover:text-ink" aria-label="Tutup">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 6l12 12M18 6 6 18" strokeLinecap="round"/></svg>
          </button>
        </div>
        <div className="max-h-[calc(100vh-12rem)] overflow-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-slate-50/60 px-5 py-4 sm:px-6 rounded-b-card">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title = "Konfirmasi", message, confirmLabel = "Ya, lanjutkan", cancelLabel = "Batal", tone = "danger", loading = false, onConfirm, onClose }) {
  return (
    <Modal open={open} title={title} onClose={loading ? undefined : onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>{cancelLabel}</button>
          <button type="button" className={`btn ${tone === "danger" ? "btn-danger" : "btn-primary"}`} onClick={onConfirm} disabled={loading}>
            {loading && <Spinner className="size-4" />} {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-ink-muted leading-6">{message}</p>
    </Modal>
  );
}

export function Field({ label, error, hint, children, required }) {
  return (
    <label className="block">
      {label && <span className="form-label">{label}{required && <span className="text-red-500"> *</span>}</span>}
      {children}
      {hint && !error && <p className="form-hint">{hint}</p>}
      {error && <p className="form-error">{error}</p>}
    </label>
  );
}

export function formatRupiah(n) { return n; } // not used, placeholder
