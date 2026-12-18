const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function getToken() {
  return localStorage.getItem("qqclinic_token");
}
export function setToken(token) {
  if (token) localStorage.setItem("qqclinic_token", token);
  else localStorage.removeItem("qqclinic_token");
}
export function getStoredUser() {
  try { return JSON.parse(localStorage.getItem("qqclinic_user") || "null"); } catch { return null; }
}
export function setStoredUser(user) {
  if (user) localStorage.setItem("qqclinic_user", JSON.stringify(user));
  else localStorage.removeItem("qqclinic_user");
}
export function clearAuth() {
  localStorage.removeItem("qqclinic_token");
  localStorage.removeItem("qqclinic_user");
}

async function request(path, { method = "GET", body, auth = true, headers = {} } = {}) {
  const opts = { method, headers: { ...headers } };
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  if (auth) {
    const token = getToken();
    if (token) opts.headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, opts);
  } catch (err) {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi Anda.", 0);
  }

  const isJson = (res.headers.get("content-type") || "").includes("application/json");
  const data = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const message = data?.message || `Permintaan gagal (${res.status}).`;
    const error = new ApiError(message, res.status, data?.details);
    // Auto logout on 401 for authenticated requests
    if (res.status === 401 && auth) {
      clearAuth();
      window.dispatchEvent(new CustomEvent("qqclinic:unauthorized", { detail: { message } }));
    }
    throw error;
  }
  return data;
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: "GET" }),
  post: (path, body, opts) => request(path, { ...opts, method: "POST", body }),
  put: (path, body, opts) => request(path, { ...opts, method: "PUT", body }),
  patch: (path, body, opts) => request(path, { ...opts, method: "PATCH", body }),
  del: (path, opts) => request(path, { ...opts, method: "DELETE" }),
};

export function roleHome(role) {
  switch (role) {
    case "super_admin": return "/super-admin";
    case "admin": return "/admin";
    case "doctor": return "/dokter";
    case "patient": return "/pasien";
    default: return "/";
  }
}

export function roleLabel(role) {
  return {
    super_admin: "Super Admin",
    admin: "Admin/Petugas Klinik",
    doctor: "Dokter",
    patient: "Pasien",
  }[role] || role;
}

export function statusLabel(status) {
  return {
    menunggu: "Menunggu",
    dipanggil: "Dipanggil",
    diperiksa: "Diperiksa",
    dilewati: "Dilewati",
    selesai: "Selesai",
  }[status] || status;
}

export function statusBadgeClass(status) {
  return {
    menunggu: "badge-waiting",
    dipanggil: "badge-called",
    diperiksa: "badge-examining",
    dilewati: "badge-skipped",
    selesai: "badge-done",
  }[status] || "badge-waiting";
}

export function dayName(dayOfWeek) {
  return ["", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"][Number(dayOfWeek)] || "-";
}

export function formatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr).slice(0, 10);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatTime(t) {
  if (!t) return "-";
  return String(t).slice(0,5);
}
