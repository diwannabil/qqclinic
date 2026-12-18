import pg from "pg";

import { env } from "./env.js";

const { Pool } = pg;

const MISSING_URL_MESSAGE =
  "DATABASE_URL belum diatur. Salin backend/.env.example menjadi backend/.env " +
  "lalu isi connection string PostgreSQL/Supabase.";

let pool = null;

function createPool() {
  if (!env.databaseUrl) {
    throw new Error(MISSING_URL_MESSAGE);
  }

  const config = {
    connectionString: env.databaseUrl,
    ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
    max: env.dbPoolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  };

  // Supabase transaction pooler (port 6543) works fine with pg Pool.
  // Keep default settings; rejectUnauthorized false is required for Supabase TLS.
  const instance = new Pool(config);

  instance.on("error", (error) => {
    console.error(
      "[qqclinic] Kesalahan koneksi PostgreSQL (idle client):",
      error.message,
    );
  });

  return instance;
}

export function getPool() {
  if (!pool) {
    pool = createPool();
  }
  return pool;
}

export function query(text, params) {
  return getPool().query(text, params);
}

export function getClient() {
  return getPool().connect();
}

export async function checkDatabaseConnection() {
  const { rows } = await query(
    'SELECT current_database() AS database, current_user AS "user", version() AS version',
  );
  return rows[0];
}

export async function closeDatabase() {
  if (!pool) return;
  await pool.end();
  pool = null;
}
