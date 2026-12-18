import dotenv from "dotenv";

// Memuat variabel lingkungan dari berkas .env (tidak di-commit ? lihat .gitignore).
dotenv.config({ quiet: true });

const parseOrigins = (value) =>
  value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const parseBoolean = (value, fallback) => {
  if (value === undefined || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
};

const databaseUrl = process.env.DATABASE_URL ?? "";

// Supabase mewajibkan koneksi TLS, sedangkan PostgreSQL lokal umumnya tidak.
// Nilai default diturunkan dari host pada connection string.
const isLocalDatabase = (() => {
  try {
    return ["localhost", "127.0.0.1", "::1"].includes(
      new URL(databaseUrl).hostname,
    );
  } catch {
    return false;
  }
})();

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number.parseInt(process.env.PORT ?? "5000", 10),
  // Subbab 7.2: CORS hanya menerima permintaan dari domain Frontend yang sah.
  corsOrigins: parseOrigins(
    process.env.CORS_ORIGIN ?? "http://localhost:5173",
  ),
  serviceName: "qqclinic-backend",

  // Koneksi PostgreSQL (Supabase) ? Subbab 6.2 & 8.3.
  databaseUrl,
  dbSsl: parseBoolean(process.env.DB_SSL, databaseUrl !== "" && !isLocalDatabase),
  dbPoolMax: Number.parseInt(process.env.DB_POOL_MAX ?? "10", 10),

  // Auth (Subbab 6.4 & 7.2)
  jwtSecret: process.env.JWT_SECRET ?? "qqclinic-dev-secret-ganti-di-production-2026",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1d",

  // Supabase public config (opsional, untuk kebutuhan integrasi client-side)
  supabaseUrl: process.env.SUPABASE_URL ?? "",
  supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY ?? "",
});

export const isProduction = env.nodeEnv === "production";
